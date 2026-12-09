import { compress } from "compress-json";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	Application,
	type ApplicationSchema,
	createSingleton,
} from "../dist/index.mjs";

function makeSchema(
	overrides: Partial<ApplicationSchema> = {},
): ApplicationSchema {
	return {
		name: "Test Bot",
		id: "123456789012345678",
		avatar: "https://cdn.example.com/avatar.png",
		description: "A bot used in tests.",
		data: compress({ nodes: [{ id: 1 }] }),
		commands: new Map([
			[
				"ping",
				{
					name: "ping",
					description: "Replies with pong.",
					options: [
						{
							name: "target",
							description: "Who to ping",
							type: "text" as const,
							required: true,
						},
					],
					data: compress({ nodes: [{ id: 2 }] }),
				},
			],
		]),
		events: ["Message", "Guild Create"],
		eventData: new Map([["Message", compress({ nodes: [{ id: 3 }] })]]),
		readme: "# Test Bot",
		embeds: new Map([
			[
				"embed-welcome",
				{
					id: "embed-welcome",
					name: "Welcome",
					color: "#5865F2",
					title: "Welcome {{{user}}}",
					fields: [{ name: "Level", value: "{{{level}}}", inline: true }],
					updatedAt: 1_700_000_000_000,
				},
			],
		]),
		environment: {
			variables: new Map([
				["SECRET_TOKEN", "encrypted-secret-value"],
				["API_KEY", "another-encrypted-value"],
			]),
		},
		token: "encrypted-bot-token",
		lastModified: new Date("2024-01-02T03:04:05.000Z"),
		...overrides,
	};
}

describe("Application.serialize", () => {
	it("omits the token and encrypted environment variables", () => {
		const snapshot = new Application(makeSchema()).serialize();
		const json = JSON.stringify(snapshot);

		expect(snapshot.token).toBeUndefined();
		expect(snapshot.environment).toBeUndefined();
		expect(json).not.toContain("encrypted-bot-token");
		expect(json).not.toContain("encrypted-secret-value");
		expect(json).not.toContain("another-encrypted-value");
	});

	it("keeps the rest of the application data", () => {
		const app = new Application(makeSchema());
		const snapshot = app.serialize();

		expect(snapshot).toMatchObject({
			name: "Test Bot",
			id: "123456789012345678",
			avatar: "https://cdn.example.com/avatar.png",
			description: "A bot used in tests.",
			readme: "# Test Bot",
			lastModified: "2024-01-02T03:04:05.000Z",
		});
		expect(snapshot.data).toEqual(app.schema.data);
		expect(snapshot.commands).toHaveLength(1);
		expect(snapshot.commands[0].name).toBe("ping");
		expect(snapshot.events).toEqual(["Message", "Guild Create"]);
		expect(snapshot.eventData).toHaveProperty("Message");
		expect(snapshot.embeds).toHaveProperty("embed-welcome");
		expect(snapshot.embeds["embed-welcome"].title).toBe("Welcome {{{user}}}");
	});
});

describe("Application.deserialize", () => {
	beforeEach(async () => {
		await createSingleton().applications.clear();
	});

	it("round-trips a serialized application", async () => {
		const original = new Application(makeSchema());
		const payload = JSON.parse(JSON.stringify(original.serialize())) as Record<
			string,
			unknown
		>;

		const restored = await Application.deserialize(payload);

		expect(restored.name).toBe("Test Bot");
		expect(restored.id).toBe("123456789012345678");
		expect(restored.schema.avatar).toBe("https://cdn.example.com/avatar.png");
		expect(restored.schema.description).toBe("A bot used in tests.");
		expect(restored.schema.data).toEqual(original.schema.data);
		expect(restored.schema.events).toEqual(["Message", "Guild Create"]);
		expect(restored.schema.readme).toBe("# Test Bot");
		expect(restored.schema.lastModified.toISOString()).toBe(
			"2024-01-02T03:04:05.000Z",
		);

		expect(restored.schema.commands).toBeInstanceOf(Map);
		expect(restored.schema.commands.get("ping")).toMatchObject({
			name: "ping",
			description: "Replies with pong.",
			options: [
				{
					name: "target",
					description: "Who to ping",
					type: "text",
					required: true,
				},
			],
		});

		expect(restored.schema.eventData).toBeInstanceOf(Map);
		expect(restored.schema.eventData.get("Message")).toEqual(
			original.schema.eventData.get("Message"),
		);

		expect(restored.schema.embeds).toBeInstanceOf(Map);
		expect(restored.schema.embeds.get("embed-welcome")).toMatchObject({
			id: "embed-welcome",
			name: "Welcome",
			title: "Welcome {{{user}}}",
			fields: [{ name: "Level", value: "{{{level}}}", inline: true }],
		});
	});

	it("ignores tokens and encrypted variables in the payload", async () => {
		const payload = {
			...new Application(makeSchema()).serialize(),
			token: "leaked-token",
			environment: {
				variables: {
					SECRET_TOKEN: "leaked-secret",
				},
			},
		};

		const restored = await Application.deserialize(payload);

		expect(restored.schema.token).toBe("");
		expect(restored.schema.environment.variables.size).toBe(0);
	});

	it("fills in defaults for missing optional fields", async () => {
		const restored = await Application.deserialize({
			id: "42",
			name: "Bare Bot",
		});

		expect(restored.name).toBe("Bare Bot");
		expect(restored.schema.commands.size).toBe(0);
		expect(restored.schema.events).toEqual([]);
		expect(restored.schema.eventData.size).toBe(0);
		expect(restored.schema.embeds.size).toBe(0);
		expect(restored.schema.environment.variables.size).toBe(0);
		expect(restored.schema.data).toEqual(compress({}));
		expect(restored.schema.token).toBe("");
	});

	it("throws when the payload has no id", async () => {
		await expect(Application.deserialize({ name: "No ID" })).rejects.toThrow(
			"Cannot deserialize an application without an id.",
		);
	});

	it("persists the restored application when store is true", async () => {
		const payload = {
			...new Application(makeSchema()).serialize(),
			id: "987654321098765432",
			name: "Stored Bot",
		};

		const restored = await Application.deserialize(payload, true);
		const stored = await createSingleton().appManager.get(restored.id);

		expect(stored).toBeDefined();
		expect(stored?.name).toBe("Stored Bot");
		expect(stored?.schema.token).toBe("");
		expect(stored?.schema.environment.variables.size).toBe(0);
		expect(stored?.schema.events).toEqual(["Message", "Guild Create"]);

		await expect(Application.deserialize(payload, true)).rejects.toThrow();
	});

	it("drops malformed presets when deserializing", async () => {
		const payload = {
			...new Application(makeSchema()).serialize(),
			embeds: {
				good: { id: "good", name: "Good", fields: [] },
				missingName: { id: "missingName" },
				notAnObject: "nope",
			},
		};

		const restored = await Application.deserialize(payload);

		expect([...restored.schema.embeds.keys()]).toEqual(["good"]);
		expect(restored.schema.embeds.get("good")?.name).toBe("Good");
	});
});

describe("embed presets", () => {
	beforeEach(async () => {
		await createSingleton().applications.clear();
	});

	async function storedApplication() {
		const app = new Application(makeSchema());
		await createSingleton().applications.add(app.schema);
		return app;
	}

	it("creates, updates and deletes presets", async () => {
		const app = await storedApplication();

		const created = await app.createEmbed({
			name: "Rules",
			description: "Read the rules",
			fields: [{ name: "Rule 1", value: "Be kind", inline: false }],
		});

		expect(created.id).toBeTruthy();
		expect(created.updatedAt).toBeGreaterThan(0);
		expect(created.fields).toEqual([
			{ name: "Rule 1", value: "Be kind", inline: false },
		]);

		const clock = vi
			.spyOn(Date, "now")
			.mockReturnValue(created.updatedAt + 5_000);
		const updated = await app.updateEmbed(created.id, {
			name: "Server rules",
			timestamp: true,
		});
		clock.mockRestore();

		expect(updated.updatedAt).toBe(created.updatedAt + 5_000);
		expect(updated.name).toBe("Server rules");
		expect(updated.timestamp).toBe(true);
		expect(updated.description).toBe("Read the rules");

		const reloaded = await createSingleton().appManager.get(app.id);
		const presets = await reloaded?.bulkGetEmbeds();

		expect(presets?.find((preset) => preset.id === created.id)?.name).toBe(
			"Server rules",
		);

		expect(await app.deleteEmbed(created.id)).toBe(true);
		expect(await app.getEmbed(created.id)).toBeUndefined();
		expect(await app.deleteEmbed(created.id)).toBe(false);
	});

	it("rejects duplicate preset names case-insensitively", async () => {
		const app = await storedApplication();

		await expect(
			app.createEmbed({ name: " welcome ", fields: [] }),
		).rejects.toThrow('An embed preset named "welcome" already exists.');

		const rules = await app.createEmbed({ name: "Rules", fields: [] });

		await expect(
			app.updateEmbed(rules.id, { name: "WELCOME" }),
		).rejects.toThrow("already exists");
	});

	it("keeps names unique to the application only", async () => {
		const first = await storedApplication();
		const other = new Application(
			makeSchema({
				id: "223456789012345678",
				name: "Other Bot",
				embeds: new Map(),
			}),
		);
		await createSingleton().applications.add(other.schema);

		await first.createEmbed({ name: "Shared", fields: [] });
		await expect(
			other.createEmbed({ name: "Shared", fields: [] }),
		).resolves.toBeDefined();
	});
});
