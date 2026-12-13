import {
	type BaseNode,
	JavaScriptConstantStrings,
	JavaScriptGenerator,
	OnProgramStartNode,
} from "@disflow-team/code-gen";
import type { Application, CommandOption } from "@disflow-team/local-data";
import { LGraph, LiteGraph } from "litegraph.js";
import * as Nodes from "$lib/Components/Editor/Nodes";
import { createEmbedPresetNode } from "$lib/Components/Editor/Nodes/Embeds/presetNode";
import { OnCommand } from "$lib/Components/Editor/Nodes/Events";
import type { NodeClass } from "$lib/Components/Editor/Nodes/types";
import { resolveReadme } from "$lib/Constants/Readme";
import {
	SUPPORTED_EVENTS,
	type SupportedEvent,
} from "$lib/Constants/SupportedEvents";
import {
	DISFLOW_TRACE_SOURCE,
	instrumentNode,
	TRACE_FILE,
	tracedBody,
	traceImport,
} from "$lib/codegen/trace";
import { referencedEmbedPresetIds } from "$lib/embeds/graph";

const IMPORT_START =
	"// ------------ START DISFLOW IMPORT STATEMENTS ------------";
const IMPORT_END = "// ------------ END DISFLOW IMPORT STATEMENTS ------------";

export interface GeneratedBotProject {
	files: Record<string, string>;
	eventCount: number;
	commandCount: number;
}

export interface GenerateBotProjectOptions {
	trace?: boolean;
}

const STATIC_NODES: NodeClass[] = [OnProgramStartNode, ...Object.values(Nodes)];

function registerLiteGraphNodes(presetNodes: NodeClass[]) {
	LiteGraph.clearRegisteredTypes();
	LiteGraph.registerNodeType("Events/Start", OnProgramStartNode);

	const registered = new Set<string>(["Events/Start"]);

	for (const Node of [...Object.values(Nodes), ...presetNodes]) {
		const key = Node.buildReferenceName();
		if (registered.has(key)) continue;

		LiteGraph.registerNodeType(key, Node);
		registered.add(key);
	}
}

function createEngine(nodes: NodeClass[], trace = false) {
	const engine = new JavaScriptGenerator();

	for (const Node of nodes) {
		if (!trace) {
			Node.forEngine(engine);
			continue;
		}

		engine.nodes.set(Node.buildReferenceName(), (node, generator) =>
			instrumentNode(node, node.nodeToCode(generator)),
		);
	}

	return engine;
}

/**
 * Fail before a broken graph can reach the generator, where an unregistered
 * node would otherwise surface as a much less helpful litegraph error.
 */
function assertEmbedPresetsExist(
	data: unknown,
	label: string,
	available: Set<string>,
) {
	const missing = referencedEmbedPresetIds(data).filter(
		(id) => !available.has(id),
	);

	if (missing.length === 0) return;

	throw new Error(
		`${label} uses embed presets that no longer exist: ${missing.join(", ")}. Recreate them in the Embed Maker or remove those nodes.`,
	);
}

function extractImports(code: string) {
	const start = code.indexOf(IMPORT_START);
	const end = code.indexOf(IMPORT_END);

	if (start === -1 || end === -1 || end < start) return "";

	return code.slice(start + IMPORT_START.length, end).trim();
}

const PROGRAM_START_MARKER = "// Program Start";

function extractInitialisers(code: string) {
	const start = code.indexOf(IMPORT_END);
	const end = code.indexOf(PROGRAM_START_MARKER);

	if (start === -1 || end === -1 || end < start) return "";

	return code.slice(start + IMPORT_END.length, end).trim();
}

function graphHasNodes(data: unknown) {
	const nodes = (data as { nodes?: unknown[] } | undefined)?.nodes;
	return Array.isArray(nodes) && nodes.length > 0;
}

function commandFileName(name: string) {
	return name.replace(/[^a-z0-9_-]/gi, "-") || "command";
}

function commandVariableName(name: string, index: number) {
	return `cmd_${index}_${name.replace(/[^a-z0-9]/gi, "_")}`;
}

function lowerFirst(value: string) {
	return value.charAt(0).toLowerCase() + value.slice(1);
}

function eventFileName(event: SupportedEvent) {
	return lowerFirst(event.root.eventName);
}

function buildEventFile(
	event: SupportedEvent,
	body: string,
	imports: string,
	trace = false,
) {
	const parameters = event.root.payload
		? `disflowClient, ${event.root.payload}`
		: "disflowClient";
	const importBlock = imports ? `${imports}\n` : "";
	const traceBlock = trace ? `${traceImport("../")}\n` : "";
	const handlerBody = trace
		? tracedBody(body, {
				file: `events/${eventFileName(event)}.js`,
				scope: "event",
				name: event.name,
			})
		: body.trimEnd();

	return `import * as DisFlowDJS from "discord.js";\n${traceBlock}${importBlock}\nexport const name = DisFlowDJS.Events.${event.root.eventName};\n\nexport async function execute(${parameters}) {\n${handlerBody}\n}\n\nexport default { name, execute };\n`;
}

const OPTION_TYPE_NAMES: Record<CommandOption["type"], string> = {
	text: "String",
	integer: "Integer",
	number: "Number",
	boolean: "Boolean",
	user: "User",
	channel: "Channel",
	role: "Role",
	mentionable: "Mentionable",
	attachment: "Attachment",
	subcommand: "Subcommand",
	subcommand_group: "SubcommandGroup",
};

const CHANNEL_TYPE_NAMES: Record<
	NonNullable<CommandOption["channelTypes"]>[number],
	string[]
> = {
	text: ["GuildText"],
	voice: ["GuildVoice"],
	category: ["GuildCategory"],
	announcement: ["GuildAnnouncement"],
	stage: ["GuildStageVoice"],
	forum: ["GuildForum"],
	thread: ["PublicThread", "PrivateThread"],
	media: ["GuildMedia"],
};

function optionToCode(option: CommandOption, depth: number) {
	const pad = "\t".repeat(depth);
	const inner = "\t".repeat(depth + 1);
	const isContainer =
		option.type === "subcommand" || option.type === "subcommand_group";
	const fields = [
		`type: DisFlowDJS.ApplicationCommandOptionType.${OPTION_TYPE_NAMES[option.type]}`,
		`name: ${JSON.stringify(option.name)}`,
		`description: ${JSON.stringify(option.description)}`,
	];

	if (isContainer) {
		if (option.options?.length) {
			const nested = option.options
				.map(
					(child) =>
						`${"\t".repeat(depth + 2)}${optionToCode(child, depth + 2)}`,
				)
				.join(",\n");

			fields.push(`options: [\n${nested}\n${inner}]`);
		}
	} else {
		if (option.required) fields.push("required: true");
		if (option.autocomplete) fields.push("autocomplete: true");
		if (option.minLength !== undefined)
			fields.push(`min_length: ${option.minLength}`);
		if (option.maxLength !== undefined)
			fields.push(`max_length: ${option.maxLength}`);
		if (option.minValue !== undefined)
			fields.push(`min_value: ${option.minValue}`);
		if (option.maxValue !== undefined)
			fields.push(`max_value: ${option.maxValue}`);

		if (option.choices?.length) {
			const choices = option.choices.map((choice) => {
				const value =
					option.type === "text"
						? JSON.stringify(choice.value)
						: Number(choice.value);

				return `{ name: ${JSON.stringify(choice.name)}, value: ${value} }`;
			});

			fields.push(`choices: [${choices.join(", ")}]`);
		}

		if (option.channelTypes?.length) {
			const types = option.channelTypes.flatMap((type) =>
				CHANNEL_TYPE_NAMES[type].map(
					(name) => `DisFlowDJS.ChannelType.${name}`,
				),
			);

			fields.push(`channel_types: [${types.join(", ")}]`);
		}
	}

	return `{\n${fields.map((field) => `${inner}${field}`).join(",\n")}\n${pad}}`;
}

function buildCommandFile(
	command: {
		name: string;
		description: string;
		options?: CommandOption[];
	},
	body: string,
	imports: string,
	trace = false,
) {
	const importBlock = imports ? `${imports}\n` : "";
	const traceBlock = trace ? `${traceImport("../")}\n` : "";
	const handlerBody = trace
		? tracedBody(body, {
				file: `commands/${commandFileName(command.name)}.js`,
				scope: "command",
				name: command.name,
			})
		: body.trimEnd();
	const optionsCode = command.options?.length
		? `\n\toptions: [\n${command.options
				.map((option) => `\t\t${optionToCode(option, 2)}`)
				.join(",\n")}\n\t],`
		: "";

	return `import * as DisFlowDJS from "discord.js";\n${traceBlock}${importBlock}\nexport const data = {\n\tname: ${JSON.stringify(command.name)},\n\tdescription: ${JSON.stringify(command.description)},${optionsCode}\n};\n\nexport async function execute(disflowClient, disflowCtx) {\n${handlerBody}\n}\n\nexport default { data, execute };\n`;
}

function buildIndexFile(
	imports: string[],
	registrations: string[],
	intents: string[],
	commandImports: string[],
	commandVariables: string[],
	mainImports: string[],
	mainInitialisers: string,
	mainCode: string,
	trace = false,
) {
	const lines = [
		'import * as DisFlowDJS from "discord.js";',
		...imports,
		...mainImports,
		...commandImports,
		...(trace ? [traceImport("./")] : []),
		"",
		'if (typeof process.loadEnvFile === "function") {',
		"\tprocess.loadEnvFile();",
		"}",
		"",
		"const token = process.env.DISCORD_TOKEN;",
		'if (!token) throw new Error("DISCORD_TOKEN is not set. Copy .env.example to .env and add your bot token.");',
		"",
		"const disflowClient = new DisFlowDJS.Client({",
		"\tintents: [",
		...intents.map((intent) => `\t\t${intent},`),
		"\t],",
		"});",
		"",
	];

	if (mainInitialisers) lines.push(mainInitialisers, "");

	if (mainCode) {
		lines.push(
			trace
				? tracedBody(mainCode, { file: "index.js", scope: "main" })
				: mainCode,
			"",
		);
	}

	if (commandVariables.length > 0) {
		lines.push(
			`const disflowCommands = [${commandVariables.join(", ")}];`,
			"",
			"disflowClient.once(DisFlowDJS.Events.ClientReady, async () => {",
			"\tawait disflowClient.application.commands.set(disflowCommands.map((command) => command.data));",
			"});",
			"",
			"disflowClient.on(DisFlowDJS.Events.InteractionCreate, async (disflowCtx) => {",
			"\tif (!disflowCtx.isChatInputCommand()) return;",
			"",
			"\tconst command = disflowCommands.find((entry) => entry.data.name === disflowCtx.commandName);",
			"\tif (!command) return;",
			"",
			"\tawait command.execute(disflowClient, disflowCtx).catch(console.error);",
			"});",
			"",
		);
	}

	lines.push(
		...registrations,
		"",
		// heh 'tiny' little watermark. hopefully users dont mind it.
		`const DISFLOW_LOGO = ${JSON.stringify(DISFLOW_LOGO)};`,
		"",
		"console.log(DISFLOW_LOGO);",
		"",
		"await disflowClient.login(token);",
		"",
	);

	return lines.join("\n");
}

function buildPackageJson(dependencies: Record<string, string>) {
	return `${JSON.stringify(
		{
			name: "disflow-discord-bot",
			version: "1.0.0",
			private: true,
			type: "module",
			main: "index.js",
			scripts: {
				start: "node index.js",
			},
			dependencies,
		},
		null,
		"\t",
	)}\n`;
}

export const DISFLOW_LOGO = `${[
	"                                                                                                              ",
	"    ,---,                                   ,--,                           ",
	"  .'  .' `\\    ,--,                 .--., ,--.'|                           ",
	",---.'     \\ ,--.'|               ,--.'  \\|  | :     ,---.           .---. ",
	"|   |  .`\\  ||  |,      .--.--.   |  | /\\/:  : '    '   ,'\\         /. ./| ",
	":   : |  '  |`--'_     /  /    '  :  : :  |  ' |   /   /   |     .-'-. ' | ",
	"|   ' '  ;  :,' ,'|   |  :  /`./  :  | |-,'  | |  .   ; ,. :    /___/ \\: | ",
	"'   | ;  .  |'  | |   |  :  ;_    |  : :/||  | :  '   | |: : .-'.. '   ' . ",
	"|   | :  |  '|  | :    \\  \\    `. |  |  .''  : |__'   | .; :/___/ \\:     ' ",
	"'   : | /  ; '  : |__   `----.   \\'  : '  |  | '.'|   :    |.   \\  ' .\\    ",
	"|   | '` ,/  |  | '.'| /  /`--'  /|  | |  ;  :    ;\\   \\  /  \\   \\   ' \\ | ",
	";   :  .'    ;  :    ;'--'.     / |  : \\  |  ,   /  `----'    \\   \\  |--\"  ",
	"|   ,.'      |  ,   /   `--'---'  |  |,'   ---`-'              \\   \\ |     ",
	"'---'         ---`-'              `--'                          '---\"                                                                         ",
].join("\n")}
`;

export async function generateBotProject(
	app: Application,
	options: GenerateBotProjectOptions = {},
): Promise<GeneratedBotProject> {
	const trace = options.trace ?? false;
	const embeds = await app.bulkGetEmbeds();
	const presetNodes = embeds.map(createEmbedPresetNode);
	const presetIds = new Set(embeds.map((preset) => preset.id));
	const engineNodes = [...STATIC_NODES, ...presetNodes];

	registerLiteGraphNodes(presetNodes);

	const files: Record<string, string> = {};
	const enabledEvents = new Set(app.schema.events);
	const intents = new Set<string>();
	const dependencies: Record<string, string> = { "discord.js": "^14" };
	const eventImports: string[] = [];
	const registrations: string[] = [];
	const commandImports: string[] = [];
	const commandVariables: string[] = [];
	let eventCount = 0;
	let commandCount = 0;

	const mainImports: string[] = [];
	let mainInitialisers = "";
	let mainCode = "";
	const mainData = await app.getMainGraph();

	assertEmbedPresetsExist(mainData, "The saved main file", presetIds);

	if (graphHasNodes(mainData)) {
		const graph = new LGraph();
		graph.configure(mainData as Parameters<LGraph["configure"]>[0], false);

		const graphNodes = (graph as unknown as { _nodes: BaseNode[] })._nodes;

		const startNodes = graphNodes.filter(
			(node) => node instanceof OnProgramStartNode,
		);

		if (startNodes.length === 0) {
			throw new Error(
				'The saved main file does not contain the "On Start" root.',
			);
		}

		if (startNodes.length > 1) {
			console.warn(
				`[DISFLOW EXPORT]: The main file contains ${startNodes.length} "On Start" nodes; exporting every one that is connected.`,
			);
		}

		const engine = createEngine(engineNodes, trace);
		let result: ReturnType<JavaScriptGenerator["graphToCode"]>;

		try {
			result = engine.graphToCode(graph);
		} catch (cause) {
			throw new Error(
				`Could not generate the main file: ${
					cause instanceof Error ? cause.message : String(cause)
				}`,
			);
		}

		mainInitialisers = extractInitialisers(result.code);

		mainCode = startNodes
			.filter((node) => (node.outputs[0]?.links?.length ?? 0) > 0)
			.map((node) => engine.statementToCode(node, 0))
			.filter((code) => code !== JavaScriptConstantStrings.NoOp)
			.join("\n");

		if (!mainCode) {
			console.warn(
				"[DISFLOW EXPORT]: The main file has no connected On Start output, so it was not exported.",
			);
		}

		const imports = extractImports(result.code);
		if (imports) mainImports.push(imports);

		for (const intent of result.intents) {
			const trimmed = intent.trim();
			if (trimmed) intents.add(trimmed);
		}

		const meta = JSON.parse(result.meta) as {
			dependencies?: Record<string, string>;
		};
		Object.assign(dependencies, meta.dependencies ?? {});
	}

	for (const event of SUPPORTED_EVENTS) {
		if (!enabledEvents.has(event.name)) continue;

		const data = await app.getEventGraph(event.name);
		if (!data) continue;

		assertEmbedPresetsExist(
			data,
			`The saved graph for "${event.name}"`,
			presetIds,
		);

		const graph = new LGraph();
		graph.configure(data as Parameters<LGraph["configure"]>[0], false);

		const graphNodes = (graph as unknown as { _nodes: BaseNode[] })._nodes;
		const rootNode = graphNodes.find((node) => node instanceof event.root);

		if (!rootNode) {
			throw new Error(
				`The saved graph for "${event.name}" does not contain its event root.`,
			);
		}

		const engine = createEngine(engineNodes, trace);
		let result: ReturnType<JavaScriptGenerator["graphToCode"]>;

		try {
			result = engine.graphToCode(graph);
		} catch (cause) {
			throw new Error(
				`Could not generate the "${event.name}" handler: ${
					cause instanceof Error ? cause.message : String(cause)
				}`,
			);
		}

		const body = engine.statementToCode(rootNode, 0);
		const imports = extractImports(result.code);
		const fileName = eventFileName(event);

		files[`events/${fileName}.js`] = buildEventFile(
			event,
			body,
			imports,
			trace,
		);

		for (const intent of result.intents) {
			const trimmed = intent.trim();
			if (trimmed) intents.add(trimmed);
		}

		const meta = JSON.parse(result.meta) as {
			dependencies?: Record<string, string>;
		};
		Object.assign(dependencies, meta.dependencies ?? {});

		eventImports.push(`import ${fileName} from "./events/${fileName}.js";`);
		registrations.push(
			`disflowClient.on(${fileName}.name, (...args) => ${fileName}.execute(disflowClient, ...args).catch(console.error));`,
		);
		eventCount++;
	}

	const commands = await app.bulkGetCommands();

	for (const command of commands) {
		const data = await app.getCommandGraph(command.name);
		if (!graphHasNodes(data)) continue;

		assertEmbedPresetsExist(
			data,
			`The saved graph for "/${command.name}"`,
			presetIds,
		);

		const graph = new LGraph();
		graph.configure(data as Parameters<LGraph["configure"]>[0], false);

		const graphNodes = (graph as unknown as { _nodes: BaseNode[] })._nodes;
		const rootNode = graphNodes.find((node) => node instanceof OnCommand);

		if (!rootNode) {
			throw new Error(
				`The saved graph for "/${command.name}" does not contain the On Command root.`,
			);
		}

		const engine = createEngine(engineNodes, trace);
		let result: ReturnType<JavaScriptGenerator["graphToCode"]>;

		try {
			result = engine.graphToCode(graph);
		} catch (cause) {
			throw new Error(
				`Could not generate the "/${command.name}" handler: ${
					cause instanceof Error ? cause.message : String(cause)
				}`,
			);
		}

		const body = engine.statementToCode(rootNode, 0);
		const imports = extractImports(result.code);
		const fileName = commandFileName(command.name);
		const variableName = commandVariableName(command.name, commandCount);

		files[`commands/${fileName}.js`] = buildCommandFile(
			command,
			body,
			imports,
			trace,
		);

		for (const intent of result.intents) {
			const trimmed = intent.trim();
			if (trimmed) intents.add(trimmed);
		}

		const meta = JSON.parse(result.meta) as {
			dependencies?: Record<string, string>;
		};
		Object.assign(dependencies, meta.dependencies ?? {});

		commandImports.push(
			`import ${variableName} from "./commands/${fileName}.js";`,
		);
		commandVariables.push(variableName);
		commandCount++;
	}

	files["index.js"] = buildIndexFile(
		eventImports,
		registrations,
		[...intents].sort(),
		commandImports,
		commandVariables,
		mainImports,
		mainInitialisers,
		mainCode,
		trace,
	);
	files["package.json"] = buildPackageJson(dependencies);
	if (trace) files[TRACE_FILE] = DISFLOW_TRACE_SOURCE;
	const readme = resolveReadme(await app.getReadme());
	files["README.md"] = readme.endsWith("\n") ? readme : `${readme}\n`;
	files[".env.example"] = "DISCORD_TOKEN=\n";

	return { files, eventCount, commandCount };
}
