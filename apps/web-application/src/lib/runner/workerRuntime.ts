/**
 * Worker-side shims for nodepod's `ws` polyfill.
 *
 * Two problems surface as soon as a bot connects to the Discord gateway:
 *
 * 1. `_openNative()` only delegates to the browser's `WebSocket` when
 *    `typeof window !== "undefined" && typeof window.document !== "undefined"`.
 *    Pod processes are workers, where `window` does not exist, so every
 *    `wss://` connection is aborted with "No native WebSocket available".
 * 2. The polyfill emits a bare `Event` on failure. `@discordjs/ws` reads
 *    `event.error`, which is `undefined`, and crashes while handling the error
 *    (`Cannot use 'in' operator to search for 'code' in undefined`).
 *
 * The patch is applied before the bot imports `discord.js`, and only wraps
 * remote (`ws://` / `wss://`) connections.
 *
 * DISCLAIMER: This shim was AI generated. I understood that this would need
 * a polyfill but I was a bit tired after implementing the runner so the AI
 * generated me a polyfill. I have read through this code and confirmed it is safe.
 */
export const WORKER_WS_SHIM_SOURCE = `// Injected by the DisFlow runner (see workerRuntime.ts).
(function patchNodeWebSocket() {
	if (typeof require !== "function") return;

	let protocol;

	try {
		const wsModule = require("ws");
		const WebSocketClass = wsModule && (wsModule.WebSocket || wsModule);
		protocol = WebSocketClass && WebSocketClass.prototype;
	} catch {
		return;
	}

	if (
		!protocol ||
		protocol.__disflowPatched ||
		typeof protocol._open !== "function"
	) {
		return;
	}

	protocol.__disflowPatched = true;

	const originalOpen = protocol._open;

	protocol._open = function disflowOpen() {
		// @discordjs/ws reads event.error; nodepod's error events have none.
		const onerror = this.onerror;

		if (typeof onerror === "function" && !onerror.__disflowWrapped) {
			const wrapped = function disflowOnError(event) {
				const source =
					event && typeof event === "object" ? event : {};
				const message =
					typeof source.message === "string" && source.message
						? source.message
						: "WebSocket error";
				const error = source.error || new Error(message);

				try {
					Object.defineProperty(source, "error", {
						value: error,
						configurable: true,
					});
				} catch {
					/* event objects are normally extensible */
				}

				return onerror.call(this, source);
			};

			wrapped.__disflowWrapped = true;
			this.onerror = wrapped;
		}

		const url = typeof this.url === "string" ? this.url : "";
		const isRemote = url.startsWith("ws://") || url.startsWith("wss://");

		if (isRemote && typeof protocol._openNative === "function") {
			// nodepod's check needs a browser-shaped global scope; workers only
			// have the WebSocket implementation itself.
			const scope = globalThis;
			const hadWindow = "window" in scope;
			const previousWindow = scope.window;
			const hadDocument = "document" in scope;
			const previousDocument = scope.document;

			try {
				if (!scope.window) scope.window = scope;
				if (!scope.document) scope.document = { nodeType: 9 };

				return protocol._openNative.call(this);
			} finally {
				if (hadWindow) scope.window = previousWindow;
				else {
					try {
						delete scope.window;
					} catch {
						/* ignore */
					}
				}

				if (hadDocument) scope.document = previousDocument;
				else {
					try {
						delete scope.document;
					} catch {
						/* ignore */
					}
				}
			}
		}

		return originalOpen.call(this);
	};
})();
`;
