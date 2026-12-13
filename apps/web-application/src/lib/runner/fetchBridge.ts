import { isTauriRuntime } from "$lib/desktop/runtime";

type TauriFetch = typeof import("@tauri-apps/plugin-http")["fetch"];

type SerializedBody =
	| { kind: "text"; value: string; contentType?: string }
	| { kind: "buffer"; value: ArrayBuffer; contentType?: string };

interface BridgeFetchRequest {
	id: number;
	url: string;
	method: string;
	headers: [string, string][];
	body: SerializedBody | null;
	redirect?: RequestRedirect;
}

interface BridgeFetchResult {
	id: number;
	status: number;
	statusText: string;
	headers: [string, string][];
	body: ArrayBuffer | null;
	error?: string;
}

interface BridgeMessages {
	__disflowFetch?: BridgeFetchRequest;
	__disflowFetchAbort?: number;
	__disflowFetchResult?: BridgeFetchResult;
}

/**
 * Worker-side half of the bridge.
 *
 * This function is serialised with `toString()` and written into the virtual
 * file system as `disflow-runtime.js`, so it must be completely self contained:
 * no imports, no references to anything outside its own body.
 */
function installWorkerFetchBridge() {
	const scope = globalThis as unknown as {
		addEventListener: (
			type: string,
			listener: (event: MessageEvent) => void,
		) => void;
		postMessage: (message: unknown, transfer?: Transferable[]) => void;
		fetch: unknown;
	};
	const pending = new Map<
		number,
		{ resolve: (value: unknown) => void; reject: (error: unknown) => void }
	>();
	let nextId = 0;

	function headerPairs(headers: unknown): [string, string][] {
		if (!headers) return [];
		if (typeof Headers !== "undefined" && headers instanceof Headers) {
			return Array.from(headers.entries());
		}
		if (Array.isArray(headers)) {
			return headers.map(([key, value]) => [String(key), String(value)]);
		}
		return Object.entries(headers as Record<string, unknown>).map(
			([key, value]) => [key, String(value)],
		);
	}

	function buildMultipart(form: FormData) {
		const boundary = `----DisFlowBoundary${Math.random().toString(16).slice(2)}`;
		const parts: (string | Blob)[] = [];

		for (const [name, value] of form.entries()) {
			parts.push(`--${boundary}`);

			if (typeof value === "string") {
				parts.push(`Content-Disposition: form-data; name="${name}"`, "", value);
				continue;
			}

			const filename = value.name || "file";
			parts.push(
				`Content-Disposition: form-data; name="${name}"; filename="${filename}"`,
				`Content-Type: ${value.type || "application/octet-stream"}`,
				"",
				value,
			);
		}

		parts.push(`--${boundary}--`);

		return {
			boundary,
			blob: new Blob(parts),
		};
	}

	async function serializeBody(body: unknown) {
		if (body === undefined || body === null) return null;

		if (typeof body === "string") {
			return { kind: "text", value: body };
		}

		if (
			typeof URLSearchParams !== "undefined" &&
			body instanceof URLSearchParams
		) {
			return { kind: "text", value: body.toString() };
		}

		if (typeof FormData !== "undefined" && body instanceof FormData) {
			const { boundary, blob } = buildMultipart(body);

			return {
				kind: "buffer",
				value: await blob.arrayBuffer(),
				contentType: `multipart/form-data; boundary=${boundary}`,
			};
		}

		if (body instanceof ArrayBuffer) {
			return { kind: "buffer", value: body };
		}

		if (ArrayBuffer.isView(body)) {
			const view = body as ArrayBufferView;

			return {
				kind: "buffer",
				value: view.buffer.slice(
					view.byteOffset,
					view.byteOffset + view.byteLength,
				),
			};
		}

		if (typeof Blob !== "undefined" && body instanceof Blob) {
			return { kind: "buffer", value: await body.arrayBuffer() };
		}

		if (
			typeof ReadableStream !== "undefined" &&
			body instanceof ReadableStream
		) {
			return {
				kind: "buffer",
				value: await new Response(body).arrayBuffer(),
			};
		}

		return { kind: "text", value: String(body) };
	}

	async function disflowFetch(input: unknown, init?: RequestInit) {
		const options = init ?? {};
		const request =
			typeof Request !== "undefined" && input instanceof Request ? input : null;

		const url =
			typeof input === "string"
				? input
				: input instanceof URL
					? input.href
					: request
						? request.url
						: String(input);

		const method = (options.method ?? request?.method ?? "GET").toUpperCase();

		const headers = headerPairs(
			options.headers ?? (request ? request.headers : null),
		);

		const signal = options.signal ?? (request ? request.signal : null);

		let body: unknown = options.body;

		if (
			body === undefined &&
			request &&
			method !== "GET" &&
			method !== "HEAD" &&
			request.body
		) {
			body = await request.arrayBuffer();
		}

		const serialized = await serializeBody(body);

		if (
			serialized &&
			"contentType" in serialized &&
			serialized.contentType &&
			!headers.some(([key]) => key.toLowerCase() === "content-type")
		) {
			headers.push(["content-type", serialized.contentType]);
		}

		if (signal?.aborted) {
			throw new DOMException("The operation was aborted.", "AbortError");
		}

		const id = ++nextId;

		return new Promise((resolve, reject) => {
			pending.set(id, { resolve, reject });

			signal?.addEventListener(
				"abort",
				() => {
					if (!pending.delete(id)) return;

					reject(new DOMException("The operation was aborted.", "AbortError"));
					scope.postMessage({ __disflowFetchAbort: id });
				},
				{ once: true },
			);

			const transfer =
				serialized && serialized.kind === "buffer" ? [serialized.value] : [];

			scope.postMessage(
				{
					__disflowFetch: {
						id,
						url,
						method,
						headers,
						body: serialized,
						redirect: options.redirect,
					},
				},
				transfer,
			);
		});
	}

	scope.addEventListener("message", (event) => {
		const data = event.data as BridgeMessages | null;

		if (!data || typeof data !== "object") return;

		const result = data.__disflowFetchResult;

		if (!result) return;

		const entry = pending.get(result.id);

		if (!entry) return;

		pending.delete(result.id);

		if (result.error) {
			entry.reject(new TypeError(result.error));
			return;
		}

		const headers = new Headers();

		for (const [key, value] of result.headers) {
			headers.append(key, value);
		}

		const body =
			result.status === 204 || result.status === 304 ? null : result.body;

		entry.resolve(
			new Response(body, {
				status: result.status,
				statusText: result.statusText,
				headers,
			}),
		);
	});

	Object.defineProperty(globalThis, "fetch", {
		configurable: true,
		writable: true,
		value: disflowFetch,
	});
}

/**
 * Source of `<project>/disflow-runtime.js` inside the pod. The generated entry
 * imports it before `discord.js`, so every request the bot makes during a test
 * run is performed by Tauri instead of the webview, and the gateway can use
 * the worker's native WebSocket. See `workerRuntime.ts`.
 */
export const WORKER_FETCH_BRIDGE_SOURCE = `// Injected by the DisFlow runner. Network calls are executed by Tauri so the
// test run is not blocked by the webview's CORS rules.
(${installWorkerFetchBridge.toString()})();
`;

async function respond(
	worker: Worker,
	request: BridgeFetchRequest,
	controller: AbortController,
	tauriFetch: TauriFetch,
) {
	try {
		const body = request.body
			? request.body.kind === "buffer"
				? new Uint8Array(request.body.value)
				: request.body.value
			: null;

		const response = await tauriFetch(request.url, {
			method: request.method,
			headers: new Headers(request.headers),
			body,
			redirect: request.redirect,
			signal: controller.signal,
		});

		const buffer =
			response.status === 204 || response.status === 304
				? null
				: await response.arrayBuffer();

		worker.postMessage(
			{
				__disflowFetchResult: {
					id: request.id,
					status: response.status,
					statusText: response.statusText,
					headers: Array.from(response.headers.entries()),
					body: buffer,
				} satisfies BridgeFetchResult,
			},
			buffer ? [buffer] : [],
		);
	} catch (cause) {
		worker.postMessage({
			__disflowFetchResult: {
				id: request.id,
				status: 0,
				statusText: "",
				headers: [],
				body: null,
				error:
					cause instanceof Error
						? cause.message
						: "The desktop HTTP client rejected this request.",
			} satisfies BridgeFetchResult,
		});
	}
}

let installed = false;

/**
 * Replace the fetch available to pod workers with a Tauri-backed one.
 *
 * Tauri APIs are not available inside web workers, so each worker forwards its
 * request to the main thread over `postMessage`; the main thread performs it
 * with `@tauri-apps/plugin-http` and posts the response back. Must be called
 * before `Nodepod.boot()` so every worker created by the runtime is wrapped.
 */
export async function installTauriFetchBridge(): Promise<void> {
	if (installed || !isTauriRuntime()) return;

	installed = true;

	const { fetch: tauriFetch } = await import("@tauri-apps/plugin-http");
	const controllers = new Map<number, AbortController>();
	const NativeWorker = window.Worker;

	class BridgedWorker extends NativeWorker {
		constructor(scriptURL: string | URL, options?: WorkerOptions) {
			super(scriptURL, options);

			this.addEventListener("message", (event: MessageEvent) => {
				const data = event.data as BridgeMessages | null;

				if (!data || typeof data !== "object") return;

				if (typeof data.__disflowFetchAbort === "number") {
					controllers.get(data.__disflowFetchAbort)?.abort();
					controllers.delete(data.__disflowFetchAbort);
					return;
				}

				const request = data.__disflowFetch;

				if (!request) return;

				const controller = new AbortController();
				controllers.set(request.id, controller);

				void respond(this, request, controller, tauriFetch).finally(() => {
					controllers.delete(request.id);
				});
			});
		}
	}

	window.Worker = BridgedWorker as unknown as typeof Worker;
}
