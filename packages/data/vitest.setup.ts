// @ts-expect-error No need to add types just for tests
import { webcrypto } from "node:crypto";
import "fake-indexeddb/auto";

if (!globalThis.crypto) {
	Object.defineProperty(globalThis, "crypto", {
		value: webcrypto,
	});
}

// happy-dom does not implement the Web Locks API used by the data layer.
if (!globalThis.navigator?.locks) {
	Object.defineProperty(globalThis.navigator, "locks", {
		configurable: true,
		value: {
			request<T>(
				name: string,
				callback: (lock: { name: string; mode: string }) => Promise<T>,
			): Promise<T> {
				return callback({ name, mode: "exclusive" });
			},
		},
	});
}
