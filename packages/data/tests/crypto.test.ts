import { SudoMode } from "@disflow-team/utils";
import { beforeEach, describe, expect, it } from "vitest";
import { Application } from "../dist/index.mjs";

const PIN = "123456";
const BACKUP_DB = "disflow-crypto";

async function deleteBackupDatabase() {
	await new Promise<void>((resolve) => {
		const request = indexedDB.deleteDatabase(BACKUP_DB);

		request.onsuccess = () => resolve();
		request.onerror = () => resolve();
		request.onblocked = () => resolve();
	});
}

describe("Application encryption", () => {
	beforeEach(async () => {
		if (SudoMode.masterKey) SudoMode.exitSudo();

		localStorage.clear();
		await deleteBackupDatabase();
	});

	it("shares one SudoMode instance with the utils package", async () => {
		expect(await SudoMode.enterSudo(PIN)).toBe(true);

		const encrypted = await Application.encryptString("super-secret");

		expect(await Application.decryptString(encrypted)).toBe("super-secret");
	});

	it("recovers secrets after localStorage loses the master key", async () => {
		expect(await SudoMode.enterSudo(PIN)).toBe(true);

		const encrypted = await Application.encryptString("recoverable-secret");

		// Simulate localStorage being cleared or evicted while IndexedDB data
		// (and the new master-key backup) survives.
		localStorage.clear();
		SudoMode.exitSudo();

		expect(await SudoMode.enterSudo(PIN)).toBe(true);
		expect(await Application.decryptString(encrypted)).toBe(
			"recoverable-secret",
		);
	});
});
