import { Crypto, SudoMode } from "@disflow-team/utils";
import { type Compressed, compress, decompress } from "compress-json";
import { createSingleton } from "..";

/**
 * `compress-json` rejects `undefined` (and some non-finite numbers).
 * Litegraph serialization can contain `undefined` slots, so normalize the
 * payload before compressing it.
 */
function cleanForCompression(value: unknown): unknown {
	if (value === undefined) return undefined;

	if (typeof value === "function" || typeof value === "symbol") {
		return undefined;
	}

	if (value === null || typeof value !== "object") {
		if (typeof value === "number" && !Number.isFinite(value)) return null;
		return value;
	}

	if (Array.isArray(value)) {
		return value.map((item) => {
			const cleaned = cleanForCompression(item);
			return cleaned === undefined ? null : cleaned;
		});
	}

	const result: Record<string, unknown> = {};

	for (const [key, item] of Object.entries(value)) {
		if (item === undefined) continue;

		const cleaned = cleanForCompression(item);
		if (cleaned !== undefined) result[key] = cleaned;
	}

	return result;
}

export type CommandOptionType =
	| "text"
	| "integer"
	| "number"
	| "boolean"
	| "user"
	| "channel"
	| "role"
	| "mentionable"
	| "attachment"
	| "subcommand"
	| "subcommand_group";

export type CommandOptionChannelType =
	| "text"
	| "voice"
	| "category"
	| "announcement"
	| "stage"
	| "forum"
	| "thread"
	| "media";

export interface CommandOptionChoice {
	name: string;
	value: string;
}

export interface CommandOption {
	name: string;
	description: string;
	type: CommandOptionType;
	required?: boolean;
	minLength?: number;
	maxLength?: number;
	minValue?: number;
	maxValue?: number;
	autocomplete?: boolean;
	choices?: CommandOptionChoice[];
	channelTypes?: CommandOptionChannelType[];
	options?: CommandOption[];
}

export interface EmbedPresetField {
	name: string;
	value: string;
	inline: boolean;
}

export interface EmbedPresetAuthor {
	name: string;
	iconUrl?: string;
	url?: string;
}

export interface EmbedPresetFooter {
	text: string;
	iconUrl?: string;
}

export interface EmbedPreset {
	id: string;
	name: string;
	color?: string;
	title?: string;
	titleUrl?: string;
	description?: string;
	author?: EmbedPresetAuthor;
	footer?: EmbedPresetFooter;
	timestamp?: boolean;
	thumbnail?: string;
	image?: string;
	fields: EmbedPresetField[];
	updatedAt: number;
}

export type EmbedPresetInput = Omit<EmbedPreset, "id" | "updatedAt">;

export type EmbedPresetPatch = Partial<Omit<EmbedPreset, "id" | "updatedAt">>;

function normalizeCommandOptions(options: CommandOption[]) {
	for (const option of options) {
		if (option.type === "subcommand" || option.type === "subcommand_group") {
			option.options ??= [];
			normalizeCommandOptions(option.options);
		}
	}
}

function readString(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function normalizeEmbedPreset(
	raw: unknown,
	fallbackId = "",
): EmbedPreset | undefined {
	if (!raw || typeof raw !== "object") return undefined;

	const value = raw as Partial<EmbedPreset>;
	const id = readString(value.id)?.trim() || fallbackId;
	const name = readString(value.name)?.trim();

	if (!id || !name) return undefined;

	const fields: EmbedPresetField[] = Array.isArray(value.fields)
		? value.fields
				.filter(
					(field): field is EmbedPresetField =>
						!!field && typeof field === "object",
				)
				.map((field) => ({
					name: readString(field.name) ?? "",
					value: readString(field.value) ?? "",
					inline: field.inline === true,
				}))
		: [];

	const author =
		value.author &&
		typeof value.author === "object" &&
		typeof value.author.name === "string"
			? {
					name: value.author.name,
					iconUrl: readString(value.author.iconUrl),
					url: readString(value.author.url),
				}
			: undefined;

	const footer =
		value.footer &&
		typeof value.footer === "object" &&
		typeof value.footer.text === "string"
			? {
					text: value.footer.text,
					iconUrl: readString(value.footer.iconUrl),
				}
			: undefined;

	return {
		id,
		name,
		color: readString(value.color),
		title: readString(value.title),
		titleUrl: readString(value.titleUrl),
		description: readString(value.description),
		author,
		footer,
		timestamp: value.timestamp === true,
		thumbnail: readString(value.thumbnail),
		image: readString(value.image),
		fields,
		updatedAt:
			typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt)
				? value.updatedAt
				: Date.now(),
	};
}

function normalizeEmbeds(
	embeds: Map<string, EmbedPreset> | undefined,
): Map<string, EmbedPreset> {
	const result = new Map<string, EmbedPreset>();

	if (!embeds) return result;

	for (const [key, raw] of embeds) {
		const preset = normalizeEmbedPreset(raw, key);
		if (preset) result.set(preset.id, preset);
	}

	return result;
}

function assertUniqueEmbedName(
	embeds: Map<string, EmbedPreset>,
	name: string,
	exceptId?: string,
) {
	const target = name.trim().toLocaleLowerCase();

	for (const preset of embeds.values()) {
		if (preset.id === exceptId) continue;

		if (preset.name.trim().toLocaleLowerCase() === target) {
			throw new Error(`An embed preset named "${name}" already exists.`);
		}
	}
}

export interface ApplicationSchema {
	name: string;
	id: string;
	avatar?: string;
	description?: string;
	/**
	 * Serialized litegraph data for the bot's main file.
	 */
	data: Compressed;
	commands: Map<
		string,
		{
			name: string;
			description: string;
			options: CommandOption[];
			data: Compressed;
		}
	>;
	/**
	 * Names of the Discord events that currently have an enabled handler.
	 */
	events: string[];
	/**
	 * Serialized litegraph data for each event handler, keyed by event name.
	 */
	eventData: Map<string, Compressed>;
	/**
	 * Custom README.md content for the exported bot. An empty or missing value
	 * means the default DisFlow README is used.
	 */
	readme?: string;
	/**
	 * Reusable Discord embeds authored in the Embed Maker, keyed by preset id.
	 */
	embeds: Map<string, EmbedPreset>;
	environment: {
		variables: Map<string, string>; // must be an encrypted string
	};
	token: string;
	lastModified: Date;
}

export type ApplicationCreationOptions = Omit<
	ApplicationSchema,
	| "commands"
	| "events"
	| "eventData"
	| "readme"
	| "embeds"
	| "environment"
	| "data"
	| "lastModified"
>;

export interface SerializedApplication extends Record<string, unknown> {
	name: string;
	id: string;
	avatar?: string;
	description?: string;
	data: Compressed;
	commands: Command[];
	events: string[];
	eventData: Record<string, Compressed>;
	readme?: string;
	embeds: Record<string, EmbedPreset>;
	lastModified: string;
}

const LOCKS = {
	COMMAND_PROCESSING: "COMMAND",
	ENV: "ENV_VAR",
	EVENT_DATA: "EVENT_DATA",
	EMBEDS: "EMBEDS",
	MAIN_DATA: "MAIN_DATA",
	README: "README",
} as const;

export type LOCKS = (typeof LOCKS)[keyof typeof LOCKS];

export type Command = ExtractFromMap<ApplicationSchema["commands"]>;

type ExtractFromMap<T> = T extends Map<unknown, infer R> ? R : never;

export class Application {
	private db = createSingleton();

	constructor(public schema: ApplicationSchema) {
		// Applications created before event support do not have these fields.
		this.schema.events ??= [];
		this.schema.eventData ??= new Map();

		// Applications created before embed presets existed do not have them.
		this.schema.embeds = normalizeEmbeds(this.schema.embeds);

		// Commands created before option support do not have this field.
		for (const command of this.schema.commands.values()) {
			command.options ??= [];
			normalizeCommandOptions(command.options);
		}
	}

	static async get(id: string) {
		const db = createSingleton();
		const app = await db.applications.get(id);

		if (!app) return undefined;

		return new Application(app);
	}

	static async create(options: ApplicationCreationOptions) {
		if (!SudoMode.isSudo()) throw new Error("Must be in Sudo mode");

		const encryptedToken = await Application.encryptString(options.token);
		options.token = encryptedToken;

		const realSchema: ApplicationSchema = {
			...options,
			commands: new Map(),
			events: [],
			eventData: new Map(),
			embeds: new Map(),
			environment: {
				variables: new Map(),
			},
			data: compress({}),
			lastModified: new Date(),
		};

		const database = createSingleton();
		const has = await database.applications.get(realSchema.id);
		if (has)
			return {
				created: false,
				app: new Application(has),
			};

		await database.applications.add(realSchema);

		return {
			created: true,
			app: new Application(realSchema),
		};
	}

	serialize(): SerializedApplication {
		return {
			name: this.schema.name,
			id: this.schema.id,
			avatar: this.schema.avatar,
			description: this.schema.description,
			data: this.schema.data,
			commands: [...this.schema.commands.values()],
			events: [...this.schema.events],
			eventData: Object.fromEntries(this.schema.eventData),
			readme: this.schema.readme,
			embeds: Object.fromEntries(this.schema.embeds),
			lastModified: this.schema.lastModified.toISOString(),
		};
	}

	static async deserialize(
		payload: Record<string, unknown>,
		store = false,
	): Promise<Application> {
		const commands = new Map<string, Command>();
		const rawCommands = Array.isArray(payload.commands) ? payload.commands : [];

		for (const entry of rawCommands) {
			if (!entry || typeof entry !== "object") continue;

			const command = entry as Partial<Command>;
			const name = typeof command.name === "string" ? command.name.trim() : "";

			if (!name) continue;

			commands.set(name, {
				name,
				description:
					typeof command.description === "string" ? command.description : "",
				options: Array.isArray(command.options) ? command.options : [],
				data: command.data ?? compress({}),
			});
		}

		const eventData = new Map<string, Compressed>();
		if (payload.eventData && typeof payload.eventData === "object") {
			for (const [name, data] of Object.entries(
				payload.eventData as Record<string, Compressed>,
			)) {
				if (data !== undefined) eventData.set(name, data);
			}
		}

		const embeds = new Map<string, EmbedPreset>();
		if (payload.embeds && typeof payload.embeds === "object") {
			for (const [id, raw] of Object.entries(
				payload.embeds as Record<string, unknown>,
			)) {
				const preset = normalizeEmbedPreset(raw, id);
				if (preset) embeds.set(preset.id, preset);
			}
		}

		const lastModified = new Date(
			typeof payload.lastModified === "string"
				? payload.lastModified
				: Date.now(),
		);

		const schema: ApplicationSchema = {
			name:
				typeof payload.name === "string"
					? payload.name
					: "Untitled application",
			id: typeof payload.id === "string" ? payload.id : "",
			avatar: typeof payload.avatar === "string" ? payload.avatar : undefined,
			description:
				typeof payload.description === "string"
					? payload.description
					: undefined,
			data: (payload.data as Compressed | undefined) ?? compress({}),
			commands,
			events: Array.isArray(payload.events)
				? payload.events.filter(
						(name): name is string => typeof name === "string",
					)
				: [],
			eventData,
			readme: typeof payload.readme === "string" ? payload.readme : undefined,
			embeds,
			environment: {
				variables: new Map(),
			},
			token: "",
			lastModified: Number.isNaN(lastModified.getTime())
				? new Date()
				: lastModified,
		};

		if (!schema.id) {
			throw new Error("Cannot deserialize an application without an id.");
		}

		const app = new Application(schema);

		if (store) {
			const database = createSingleton();
			await database.applications.add(app.schema);
		}

		return app;
	}

	get id() {
		return this.schema.id;
	}

	get name() {
		return this.schema.name;
	}

	async changeToken(token: string) {
		if (!SudoMode.isSudo()) throw new Error("Enter SudoMode first.");
		const encrypted = await Application.encryptString(token);

		this.db.applications.update(this.id, {
			token: encrypted,
		});
	}

	async #grabAppDataOrThrow() {
		const appData = await this.db.applications.get(this.schema.id);

		if (!appData) throw new Error("Data not found. maybe it was deleted?");

		// Normalize rows created before these fields existed.
		appData.events ??= [];
		appData.eventData ??= new Map();
		appData.embeds = normalizeEmbeds(appData.embeds);

		for (const command of appData.commands.values()) {
			command.options ??= [];
			normalizeCommandOptions(command.options);
		}

		return appData;
	}

	// Main file graph
	async getMainGraph() {
		const appData = await this.#grabAppDataOrThrow();
		const data = appData.data;

		if (!data) return undefined;

		// Support legacy rows that stored a raw serialized graph instead of a
		// compressed value.
		const raw = data as unknown;
		if (
			raw &&
			typeof raw === "object" &&
			!Array.isArray(raw) &&
			"nodes" in raw
		) {
			return raw as object;
		}

		try {
			return decompress(data);
		} catch (cause) {
			console.warn(
				"[DISFLOW DATA]: Could not decompress the main graph.",
				cause,
			);
			return undefined;
		}
	}

	async updateMainGraph(data: object) {
		await navigator.locks.request(LOCKS.MAIN_DATA, async () => {
			await this.#grabAppDataOrThrow();
			let compressed: Compressed;

			try {
				compressed = compress(cleanForCompression(data) as object);
			} catch (cause) {
				throw new Error(
					`Unable to save the main graph: ${
						cause instanceof Error ? cause.message : String(cause)
					}`,
				);
			}

			const lastModified = new Date();

			await this.db.applications.update(this.id, {
				data: compressed,
				lastModified,
			});
			this.schema.data = compressed;
			this.schema.lastModified = lastModified;
		});
	}

	// README
	/**
	 * Returns the custom README content, or `undefined` when the application
	 * should use the default template.
	 */
	async getReadme() {
		const appData = await this.#grabAppDataOrThrow();
		const readme = appData.readme;

		return readme && readme.trim().length > 0 ? readme : undefined;
	}

	async updateReadme(readme: string) {
		await navigator.locks.request(LOCKS.README, async () => {
			await this.#grabAppDataOrThrow();

			const value = readme.trim().length > 0 ? readme : "";
			const lastModified = new Date();

			await this.db.applications.update(this.id, {
				readme: value,
				lastModified,
			});
			this.schema.readme = value;
			this.schema.lastModified = lastModified;
		});
	}

	// Command Processing
	async createCommand(data: Pick<Command, "name" | "description">) {
		await window.navigator.locks
			.request(LOCKS.COMMAND_PROCESSING, async () => {
				const appData = await this.#grabAppDataOrThrow();

				appData.commands.set(data.name, {
					name: data.name,
					description: data.description,
					options: [],
					data: compress({}),
				});

				await this.db.applications.update(this.schema.id, {
					commands: appData.commands,
				});
				this.schema.commands = appData.commands;
			})
			.catch((e) => {
				throw e;
			});
	}

	async updateCommandOptions(name: string, options: CommandOption[]) {
		await navigator.locks.request(LOCKS.COMMAND_PROCESSING, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const command = appData.commands.get(name);

			if (!command) throw new Error("That command does not exist.");

			command.options = options;
			appData.commands.set(name, command);

			await this.db.applications.update(this.id, {
				commands: appData.commands,
			});
			this.schema.commands = appData.commands;
		});
	}

	async updateCommandData(name: string, data: object) {
		const appData = await this.#grabAppDataOrThrow();

		const command = appData.commands.get(name);

		if (!command) throw new Error("That command does not exists.");

		await navigator.locks.request(LOCKS.COMMAND_PROCESSING, async () => {
			try {
				command.data = compress(cleanForCompression(data) as object);
			} catch (cause) {
				throw new Error(
					`Unable to save the command graph: ${
						cause instanceof Error ? cause.message : String(cause)
					}`,
				);
			}
			appData.commands.set(name, command);

			await this.db.applications.update(this.id, {
				commands: appData.commands,
			});
		});
	}

	async getCommand(name: string) {
		const appData = await this.#grabAppDataOrThrow();
		const command = appData.commands.get(name);
		if (!command) return undefined;

		command.data = decompress(command.data);
	}

	async deleteCommand(name: string) {
		const appData = await this.#grabAppDataOrThrow();

		await navigator.locks.request(LOCKS.COMMAND_PROCESSING, async () => {
			const exists = appData.commands.delete(name);

			if (exists) {
				await this.db.applications.update(this.id, {
					commands: appData.commands,
				});
			}
		});
	}

	async bulkGetCommands() {
		const appData = await this.#grabAppDataOrThrow();

		return appData.commands.values().toArray();
	}

	async getCommandGraph(name: string) {
		const appData = await this.#grabAppDataOrThrow();
		const command = appData.commands.get(name);

		if (!command) return undefined;

		// Support legacy rows that stored a raw serialized graph instead of a
		// compressed value.
		const raw = command.data as unknown;
		if (
			raw &&
			typeof raw === "object" &&
			!Array.isArray(raw) &&
			"nodes" in raw
		) {
			return raw as object;
		}

		try {
			return decompress(command.data);
		} catch (cause) {
			console.warn(
				`[DISFLOW DATA]: Could not decompress the graph for /${name}.`,
				cause,
			);
			return undefined;
		}
	}

	// Event handlers
	get enabledEvents() {
		return this.schema.events;
	}

	async setEventEnabled(name: string, enabled: boolean) {
		const appData = await this.#grabAppDataOrThrow();
		const events = new Set(appData.events ?? []);

		if (enabled) events.add(name);
		else events.delete(name);

		const nextEvents = [...events];

		await this.db.applications.update(this.id, { events: nextEvents });
		this.schema.events = nextEvents;
	}

	async getEventGraph(name: string) {
		const appData = await this.#grabAppDataOrThrow();
		const data = appData.eventData?.get(name);

		if (!data) return undefined;

		const raw = data as unknown;
		if (
			raw &&
			typeof raw === "object" &&
			!Array.isArray(raw) &&
			"nodes" in raw
		) {
			return raw as object;
		}

		try {
			return decompress(data);
		} catch (cause) {
			console.warn(
				`[DISFLOW DATA]: Could not decompress the graph for ${name}.`,
				cause,
			);
			return undefined;
		}
	}

	async updateEventGraph(name: string, data: object) {
		await navigator.locks.request(LOCKS.EVENT_DATA, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const eventData = appData.eventData ?? new Map();

			try {
				eventData.set(name, compress(cleanForCompression(data) as object));
			} catch (cause) {
				throw new Error(
					`Unable to save the event graph: ${
						cause instanceof Error ? cause.message : String(cause)
					}`,
				);
			}

			await this.db.applications.update(this.id, {
				eventData,
			});
			this.schema.eventData = eventData;
		});
	}

	// Embed presets
	async bulkGetEmbeds() {
		const appData = await this.#grabAppDataOrThrow();

		return [...appData.embeds.values()];
	}

	async getEmbed(id: string) {
		const appData = await this.#grabAppDataOrThrow();

		return appData.embeds.get(id);
	}

	async createEmbed(input: EmbedPresetInput) {
		return navigator.locks.request(LOCKS.EMBEDS, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const embeds = appData.embeds;
			const name = input.name.trim();

			if (!name) throw new Error("An embed preset needs a name.");

			assertUniqueEmbedName(embeds, name);

			const preset = normalizeEmbedPreset({
				...input,
				id: crypto.randomUUID(),
				name,
			});

			if (!preset) throw new Error("Unable to create this embed preset.");

			embeds.set(preset.id, preset);

			await this.db.applications.update(this.id, { embeds });
			this.schema.embeds = embeds;

			return preset;
		});
	}

	async updateEmbed(id: string, patch: EmbedPresetPatch) {
		return navigator.locks.request(LOCKS.EMBEDS, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const current = appData.embeds.get(id);

			if (!current) throw new Error("That embed preset does not exist.");

			const name = (patch.name ?? current.name).trim();

			if (!name) throw new Error("An embed preset needs a name.");

			assertUniqueEmbedName(appData.embeds, name, id);

			const preset = normalizeEmbedPreset({
				...current,
				...patch,
				id,
				name,
				updatedAt: Date.now(),
			});

			if (!preset) throw new Error("Unable to update this embed preset.");

			appData.embeds.set(id, preset);

			await this.db.applications.update(this.id, {
				embeds: appData.embeds,
			});
			this.schema.embeds = appData.embeds;

			return preset;
		});
	}

	async deleteEmbed(id: string) {
		return navigator.locks.request(LOCKS.EMBEDS, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const deleted = appData.embeds.delete(id);

			if (deleted) {
				await this.db.applications.update(this.id, {
					embeds: appData.embeds,
				});
				this.schema.embeds = appData.embeds;
			}

			return deleted;
		});
	}

	// environment variables
	static async encryptString(value: string) {
		if (!SudoMode.isSudo())
			throw new Error("Not in sudo mode. Please enter it first.");

		const salt = crypto.getRandomValues(new Uint8Array(16));
		const encData = await Crypto.encryptData(
			value,
			await Crypto.keyFromArrayBuffer(SudoMode.masterKey),
		);

		return Crypto.pack(new Uint8Array(encData.enc), salt, encData.iv);
	}

	static async decryptString(encrypted: string) {
		if (!SudoMode.isSudo())
			throw new Error("Not in sudo mode. Please enter it first.");

		const unpacked = Crypto.unpack(encrypted);
		const data = await Crypto.decryptData(
			unpacked.cipher.buffer,
			unpacked.iv,
			await Crypto.keyFromArrayBuffer(SudoMode.masterKey),
		);

		const decoder = new TextDecoder();

		return decoder.decode(data);
	}

	async createVariable(name: string, value: string) {
		const encryptedString = await Application.encryptString(value);

		await navigator.locks.request(LOCKS.ENV, async () => {
			const appData = await this.#grabAppDataOrThrow();

			appData.environment.variables.set(name, encryptedString);

			await this.db.applications.update(this.id, {
				"environment.variables": appData.environment.variables,
			});
			this.schema.environment.variables = appData.environment.variables;
		});
	}

	async deleteVariable(key: string) {
		await navigator.locks.request(LOCKS.ENV, async () => {
			const appData = await this.#grabAppDataOrThrow();
			const exists = appData.environment.variables.delete(key);

			if (exists) {
				await this.db.applications.update(this.id, {
					"environment.variables": appData.environment.variables,
				});
			}

			this.schema.environment.variables = appData.environment.variables;
		});
	}

	async exportVariables() {
		const appData = await this.#grabAppDataOrThrow();

		const environmentEnteries = appData.environment.variables.entries();
		const final = await Promise.all(
			environmentEnteries.map(async ([k, v]) => {
				return `${k}=${JSON.stringify(await Application.decryptString(v))}`;
			}),
		);

		return final.join("\n").trim();
	}
}
