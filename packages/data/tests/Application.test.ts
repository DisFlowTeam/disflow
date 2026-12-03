import { compress } from "compress-json";
import { beforeEach, describe, expect, it } from "vitest";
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
});
