/**
 * Source of a fetch-backed replacement for the `undici` package entry.
 *
 * `@discordjs/rest` picks its request strategy once, at import time:
 *
 * ```js
 * setDefaultStrategy(shouldUseGlobalFetchAndWebSocket() ? fetch : makeRequest)
 * ```
 *
 * `shouldUseGlobalFetchAndWebSocket()` only returns true for Deno/Bun (or when
 * `process` is missing), so inside the pod it falls back to the Node strategy
 * built on `undici.request`. Undici opens real TCP/TLS sockets, and nodepod's
 * `tls` module is a stub (`socket.setKeepAlive is not a function`), so a test
 * run dies before Discord is ever contacted.
 *
 * Overwriting `node_modules/undici/index.js` with this module keeps the Node
 * strategy but performs every request through the runtime's global `fetch`,
 * which `disflow-runtime.js` routes to Tauri. Only the small surface used by
 * `@discordjs/rest` (`request`, `Headers`, `FormData`) plus harmless stubs for
 * the rest of the API is provided.
 *
 * DISCLAIMER: This shim was AI generated. I understood that this would need
 * a polyfill but I was a bit tired after implementing the runner so the AI
 * generated me a polyfill. I have read through this code and confirmed it is safe.
 */
export const UNDICI_SHIM_SOURCE = `"use strict";

function disflowFetch() {
	if (typeof globalThis.fetch !== "function") {
		throw new Error("[disflow] Global fetch is unavailable inside the runner.");
	}

	return globalThis.fetch;
}

function toHeaderRecord(headers) {
	const record = {};

	for (const [key, value] of headers.entries()) {
		record[key] = value;
	}

	return record;
}

async function request(url, options) {
	const init = options || {};
	const response = await disflowFetch()(url, {
		method: init.method || "GET",
		headers: init.headers,
		body: init.body,
		signal: init.signal,
		redirect: init.redirect,
	});

	return {
		statusCode: response.status,
		headers: toHeaderRecord(response.headers),
		trailers: {},
		opaque: null,
		context: {},
		body: {
			get bodyUsed() {
				return response.bodyUsed;
			},
			arrayBuffer: () => response.arrayBuffer(),
			json: () => response.json(),
			text: () => response.text(),
			blob: () => response.blob(),
		},
	};
}

class UnavailableDispatcher {
	dispatch() {
		throw new Error(
			"[disflow] Node HTTP dispatchers are not available in the runner.",
		);
	}

	close() {
		return Promise.resolve();
	}

	destroy() {
		return Promise.resolve();
	}
}

const noopInterceptor = () => ({ onRequest() {} });

module.exports = {
	request,
	fetch: (...args) => disflowFetch()(...args),
	Headers: globalThis.Headers,
	Request: globalThis.Request,
	Response: globalThis.Response,
	FormData: globalThis.FormData,
	Blob: globalThis.Blob,
	File: globalThis.File,
	WebSocket: globalThis.WebSocket,
	Dispatcher: UnavailableDispatcher,
	Agent: UnavailableDispatcher,
	ProxyAgent: UnavailableDispatcher,
	Pool: UnavailableDispatcher,
	Client: UnavailableDispatcher,
	MockAgent: UnavailableDispatcher,
	setGlobalDispatcher() {},
	getGlobalDispatcher() {
		return new UnavailableDispatcher();
	},
	interceptors: {
		redirect: noopInterceptor,
		retry: noopInterceptor,
		dump: noopInterceptor,
		dns: noopInterceptor,
	},
	errors: {},
};
`;
