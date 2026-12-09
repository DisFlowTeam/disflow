const MASTER_KEY = "MASTER_KEY_ENC";
const MASTER_KEY_LOCK = "DISFLOW_MASTER_KEY";
const MASTER_KEY_BACKUP_DB = "disflow-crypto";
const MASTER_KEY_BACKUP_STORE = "keys";
const MASTER_KEY_BACKUP_ID = "master-key";

function makeLogMessage(msg: string) {
	return `[DISFLOW CRYPTO]: ${msg}`;
}

/**
 * Serialize master-key creation and reads across tabs when the Web Locks API
 * is available. The fallback still works, but cannot coordinate separate tabs.
 */
async function withMasterKeyLock<T>(callback: () => Promise<T>): Promise<T> {
	const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;

	if (!locks) return callback();

	return locks.request(MASTER_KEY_LOCK, callback);
}

function openMasterKeyBackup(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(MASTER_KEY_BACKUP_DB, 1);

		request.onupgradeneeded = () => {
			const database = request.result;

			if (!database.objectStoreNames.contains(MASTER_KEY_BACKUP_STORE)) {
				database.createObjectStore(MASTER_KEY_BACKUP_STORE);
			}
		};

		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

async function readMasterKeyBackup(): Promise<string | null> {
	if (typeof indexedDB === "undefined") return null;

	const database = await openMasterKeyBackup();

	try {
		return await new Promise<string | null>((resolve, reject) => {
			const transaction = database.transaction(
				MASTER_KEY_BACKUP_STORE,
				"readonly",
			);
			const request = transaction
				.objectStore(MASTER_KEY_BACKUP_STORE)
				.get(MASTER_KEY_BACKUP_ID);

			request.onsuccess = () =>
				resolve(typeof request.result === "string" ? request.result : null);
			request.onerror = () => reject(request.error);
		});
	} finally {
		database.close();
	}
}

async function writeMasterKeyBackup(value: string): Promise<void> {
	if (typeof indexedDB === "undefined") return;

	const database = await openMasterKeyBackup();

	try {
		await new Promise<void>((resolve, reject) => {
			const transaction = database.transaction(
				MASTER_KEY_BACKUP_STORE,
				"readwrite",
			);

			transaction
				.objectStore(MASTER_KEY_BACKUP_STORE)
				.put(value, MASTER_KEY_BACKUP_ID);

			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);
			transaction.onabort = () => reject(transaction.error);
		});
	} finally {
		database.close();
	}
}

async function readMasterKeyCandidates(): Promise<string[]> {
	const candidates: string[] = [];

	try {
		const local = localStorage.getItem(MASTER_KEY);
		if (local) candidates.push(local);
	} catch {
		// localStorage can be unavailable in private or restricted contexts.
	}

	try {
		const backup = await readMasterKeyBackup();
		if (backup) candidates.push(backup);
	} catch (error) {
		console.warn(
			makeLogMessage("Unable to read the master-key backup."),
			error,
		);
	}

	return [...new Set(candidates)];
}

async function writeMasterKeyCandidates(value: string) {
	let stored = false;

	try {
		localStorage.setItem(MASTER_KEY, value);
		stored = true;
	} catch (error) {
		console.warn(
			makeLogMessage("Unable to save the master key locally."),
			error,
		);
	}

	try {
		await writeMasterKeyBackup(value);
		stored = true;
	} catch (error) {
		console.warn(
			makeLogMessage("Unable to save the master-key backup."),
			error,
		);
	}

	if (!stored)
		throw new Error(makeLogMessage("Unable to save the master key."));
}

export type EncryptedData = {
	/**
	 * The encrypted buffer
	 */
	enc: ArrayBuffer;
	/**
	 * Random IV used in the encryption
	 */
	iv: Uint8Array<ArrayBuffer>;
};

async function deriveKey(passcode: string, salt: Uint8Array<ArrayBuffer>) {
	const encoder = new TextEncoder();

	const baseKey = await crypto.subtle.importKey(
		"raw",
		encoder.encode(passcode),
		"PBKDF2",
		false,
		["deriveKey"],
	);

	const key = await crypto.subtle.deriveKey(
		{
			name: "PBKDF2",
			salt,
			iterations: 10000,
			hash: "SHA-256",
		},
		baseKey,
		{ name: "AES-GCM", length: 256 },
		false,
		["encrypt", "decrypt"],
	);

	return key;
}

/**
 * Manage the cryptographic operations used in disflow
 */
export const Crypto = {
	/**
	 * Turn an valid ArrayBuffer into a suble crypto key
	 * @param buffer The buffer you want to turn into key
	 * @returns The crypto key
	 */
	keyFromArrayBuffer(buffer: ArrayBuffer): Promise<CryptoKey> {
		return crypto.subtle.importKey("raw", buffer, "AES-GCM", false, [
			"encrypt",
			"decrypt",
		]);
	},

	/**
	 * Encrypt plain data
	 * @param data The data you want to encrypt. If it is a string, it will get encoded into an Uint8Array<Buffer>
	 * @param key The key to encrypt the data in
	 * @returns The encrypted data along with the IV
	 */
	async encryptData(
		data: string | Uint8Array<ArrayBuffer>,
		key: CryptoKey,
	): Promise<EncryptedData> {
		const iv = crypto.getRandomValues(new Uint8Array(12));
		const encoder = new TextEncoder();

		return {
			enc: await crypto.subtle.encrypt(
				{
					name: "AES-GCM",
					iv,
				},
				key,
				data instanceof Uint8Array ? data : encoder.encode(data),
			),
			iv,
		};
	},

	/**
	 * Decrypte some previously encrypted data with the same key
	 * @param data The data you want to decrypt
	 * @param iv The IV of returned from the encrypt method
	 * @param key The key you encrypted the data with
	 * @returns Decrypted ArrayBuffer
	 *
	 * @example
	 * ```js
	 * const decrypted = await Crypto.decryptData(someData, someIv, someKey);
	 * // get the text back from the data
	 * const text = new TextDecoder().decode(decrypted)
	 * ```
	 */
	async decryptData(
		data: ArrayBuffer,
		iv: Uint8Array<ArrayBuffer>,
		key: CryptoKey,
	) {
		return crypto.subtle.decrypt(
			{
				name: "AES-GCM",
				iv,
			},
			key,
			data,
		);
	},

	/**
	 * Pack the data into a string to store into IndexedDB or localStorage in a Base64 encoded format
	 * @param enc The encrypted content
	 * @param salt The salt (just a random one if it is not hashing)
	 * @param iv The IV of the encrypted content
	 * @returns Base64 encoded encrypted content
	 */
	pack(enc: Uint8Array, salt: Uint8Array, iv: Uint8Array) {
		const combined = new Uint8Array(enc.length + salt.length + iv.length);

		combined.set(salt, 0);
		combined.set(iv, salt.length);
		combined.set(enc, iv.length + salt.length);

		// String.fromCharCode(...combined) overflows the call stack for large
		// secrets, so encode the buffer in chunks.
		let binary = "";
		const chunkSize = 0x8000;

		for (let offset = 0; offset < combined.length; offset += chunkSize) {
			binary += String.fromCharCode(
				...combined.subarray(offset, offset + chunkSize),
			);
		}

		return btoa(binary);
	},

	/**
	 * Unpack the data that was packed. Maybe to unpack data from localStorage or IndexedDB
	 * @param str The data that was packed
	 * @returns Unpacked data
	 */
	unpack(str: string) {
		const rawString = atob(str);
		const combined = new Uint8Array(
			rawString.split("").map((v) => v.charCodeAt(0)),
		);

		const salt = combined.slice(0, 16);
		const iv = combined.slice(16, 16 + 12);
		const cipher = combined.slice(16 + 12);

		return {
			salt,
			iv,
			cipher,
		};
	},

	/**
	 * Whether a master key is stored locally or in the IndexedDB backup.
	 */
	async hasMasterKey() {
		return (await readMasterKeyCandidates()).length > 0;
	},

	/**
	 * Creates a master key to be used in cryptographic operations
	 * @param passcode The 6 digit passcode that is used to derive the master key
	 * @param override Whether to override the existing master key. This will make all encrypted data un-decryptable
	 * @returns The master key
	 */
	async createMasterKey(passcode: string, override = false) {
		return withMasterKeyLock(async () => {
			if (!/^\d{6}$/.test(passcode))
				throw new Error(makeLogMessage("Passcode must be a 6 digit code."));

			console.log(makeLogMessage("Recieved key creation request."));
			const existing = await readMasterKeyCandidates();

			if (existing.length > 0 && !override)
				throw new Error(makeLogMessage("Master key already exists."));
			if (existing.length > 0 && override)
				console.log(
					makeLogMessage(
						"Master key override request recieved. Make sure you backed up all your data.",
					),
				);

			const salt = crypto.getRandomValues(new Uint8Array(16));
			const key = await deriveKey(passcode, salt);

			const masterKey = crypto.getRandomValues(new Uint8Array(32));

			const { enc, iv } = await this.encryptData(masterKey, key);

			const pack = this.pack(new Uint8Array(enc), salt, iv);

			await writeMasterKeyCandidates(pack);

			return masterKey.buffer;
		});
	},

	/**
	 * Grab the master key from localStorage or its IndexedDB backup.
	 * @param pin The 6 digit PIN used to derive the master key
	 * @returns The master key if the pin is valid
	 */
	async getMasterKey(pin: string) {
		return withMasterKeyLock(async () => {
			const candidates = await readMasterKeyCandidates();

			if (candidates.length === 0)
				throw new Error(makeLogMessage("Create a master key first."));

			let lastError: unknown;

			for (const candidate of candidates) {
				try {
					const { salt, iv, cipher } = this.unpack(candidate);
					const key = await deriveKey(pin, salt);
					const masterDecrypted = await this.decryptData(
						cipher.buffer,
						iv,
						key,
					);

					// Keep both copies in sync so a future eviction of either
					// storage can still recover the same key.
					await writeMasterKeyCandidates(candidate);

					return masterDecrypted;
				} catch (error) {
					lastError = error;
				}
			}

			throw lastError;
		});
	},
} as const;

export type Crypto = (typeof Crypto)[keyof typeof Crypto];

/**
 * Manage the SUDO mode. Enter SUDO to make sensitive operations
 */
export const SudoMode = {
	masterKey: undefined as ArrayBuffer | undefined,

	/**
	 * Enter SUDO mode
	 * @param pin The pin used to create the master key
	 * @returns 'true' if sudo is successfully entered, false otherwise
	 */
	async enterSudo(pin: string) {
		if (this.masterKey) throw new Error("Already in sudo mode.");
		try {
			const hasMasterKey = await Crypto.hasMasterKey();

			if (hasMasterKey) {
				SudoMode.masterKey = await Crypto.getMasterKey(pin);
			} else {
				try {
					SudoMode.masterKey = await Crypto.createMasterKey(pin);
				} catch (error) {
					// Another tab may have created the key between the check and
					// the creation attempt. Re-read it instead of failing.
					if (!(await Crypto.hasMasterKey())) throw error;

					SudoMode.masterKey = await Crypto.getMasterKey(pin);
				}
			}

			return true;
		} catch {
			return false; // password incorrect
		}
	},

	/**
	 * Leave SUDO mode
	 */
	exitSudo() {
		if (this.masterKey) {
			this.masterKey = undefined;
			return;
		}
		throw new Error("Not in sudo mode.");
	},

	/**
	 * Type guard. Ensures masterKey on `this` is defined.
	 * @returns Whether the application is in SUDO mode or not
	 */
	isSudo(): this is { masterKey: ArrayBuffer } {
		return !!this.masterKey;
	},
};

export type SudoMode = (typeof SudoMode)[keyof typeof SudoMode];
