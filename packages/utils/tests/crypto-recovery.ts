import { beforeEach, describe, expect, it } from "vitest";
import { Crypto, SudoMode } from "../dist/index.mjs";

const PIN = "123456";
const MASTER_KEY = "MASTER_KEY_ENC";
const BACKUP_DB = "disflow-crypto";

async function deleteBackupDatabase() {
	await new Promise<void>((resolve) => {
		const request = indexedDB.deleteDatabase(BACKUP_DB);

		request.onsuccess = () => resolve();
		request.onerror = () => resolve();
		request.onblocked = () => resolve();
	});
}

describe("master key recovery", () => {
	beforeEach(async () => {
		if (SudoMode.masterKey) SudoMode.exitSudo();

		localStorage.clear();
		await deleteBackupDatabase();
	});

	it("stores both a local copy and an IndexedDB backup", async () => {
		const created = new Uint8Array(await Crypto.createMasterKey(PIN));

		expect(localStorage.getItem(MASTER_KEY)).toBeTypeOf("string");

		localStorage.clear();

		const recovered = new Uint8Array(await Crypto.getMasterKey(PIN));

		expect(recovered).toEqual(created);
		expect(localStorage.getItem(MASTER_KEY)).toBeTypeOf("string");
	});

	it("recovers from losing the IndexedDB backup", async () => {
		const created = new Uint8Array(await Crypto.createMasterKey(PIN));

		await deleteBackupDatabase();

		const recovered = new Uint8Array(await Crypto.getMasterKey(PIN));

		expect(recovered).toEqual(created);
	});

	it("reports a master key that only exists in the backup", async () => {
		await Crypto.createMasterKey(PIN);

		localStorage.clear();

		expect(await Crypto.hasMasterKey()).toBe(true);
		expect(await SudoMode.enterSudo(PIN)).toBe(true);
	});

	it("does not replace a key that only exists in the backup", async () => {
		await Crypto.createMasterKey(PIN);

		localStorage.clear();

		await expect(Crypto.createMasterKey(PIN)).rejects.toThrow(
			/Master key already exists/,
		);
	});

	it("rejects PINs that are not exactly six digits", async () => {
		await expect(Crypto.createMasterKey("12345")).rejects.toThrow(
			/6 digit code/,
		);
		await expect(Crypto.createMasterKey("1234567")).rejects.toThrow(
			/6 digit code/,
		);
		await expect(Crypto.createMasterKey("12345x")).rejects.toThrow(
			/6 digit code/,
		);

		expect(await Crypto.hasMasterKey()).toBe(false);
	});

	it("packages and decrypts payloads larger than the argument limit", async () => {
		const masterKey = await Crypto.createMasterKey(PIN);
		const key = await Crypto.keyFromArrayBuffer(masterKey);
		const plaintext = "x".repeat(200_000);

		const { enc, iv } = await Crypto.encryptData(plaintext, key);
		const packed = Crypto.pack(
			new Uint8Array(enc),
			crypto.getRandomValues(new Uint8Array(16)),
			iv,
		);
		const unpacked = Crypto.unpack(packed);
		const decrypted = await Crypto.decryptData(
			unpacked.cipher.buffer,
			unpacked.iv,
			key,
		);

		expect(new TextDecoder().decode(decrypted)).toBe(plaintext);
	});
});
