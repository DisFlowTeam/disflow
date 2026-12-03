import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	GenerationError,
	ImportType,
	JavaScriptGenerator,
	OnProgramStartNode,
} from "../src/index";
import {
	makeGraph,
	registerNodes,
	TestEventRoot,
	TestImportNode,
	TestIntentRoot,
	TestPrintNode,
	TestRootNode,
	TestStatementNode,
	TestValueNode,
	UnregisteredRootNode,
} from "./fixtures";

const GUILDS_INTENT = "\tDisflowDJS.GatewayIntentBits.Guilds";

describe("JavaScriptGenerator#graphToCode", () => {
	let warn: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("generates code for an On Start value chain", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestPrintNode, TestValueNode);

		const root = new OnProgramStartNode();
		const print = new TestPrintNode();
		const value = new TestValueNode();
		const graph = makeGraph(root, print, value);
		root.connect(0, print, 0);
		value.connect(0, print, 1);

		const { code } = generator.graphToCode(graph);

		expect(code).toContain(
			"// ------------ START DISFLOW IMPORT STATEMENTS ------------",
		);
		expect(code).toContain(
			"// ------------ END DISFLOW IMPORT STATEMENTS ------------",
		);
		expect(code).toContain("// Program Start");
		expect(code).toContain("console.log(42);");
	});

	it("returns the code, meta and intent shape", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode);

		const root = new OnProgramStartNode();
		const result = generator.graphToCode(makeGraph(root));

		expect(typeof result.code).toBe("string");
		expect(typeof result.meta).toBe("string");
		expect(Array.isArray(result.intents)).toBe(true);
	});

	it("throws when the graph has no root nodes", () => {
		const generator = new JavaScriptGenerator();

		expect(() => generator.graphToCode(makeGraph())).toThrow(GenerationError);
	});

	// Regression: the error must report that no roots were found.
	it("reports that no roots were found when the graph has none", () => {
		const generator = new JavaScriptGenerator();

		expect(() => generator.graphToCode(makeGraph())).toThrow(/^No .*root/i);
	});

	it("throws when the graph has no On Start root", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestRootNode);

		const root = new TestRootNode();

		expect(() => generator.graphToCode(makeGraph(root))).toThrow(
			/On Program Start/,
		);
	});

	it("emits On Start before the other roots", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(
			generator,
			OnProgramStartNode,
			TestRootNode,
			TestStatementNode,
		);

		const otherRoot = new TestRootNode();
		const otherBody = new TestStatementNode();
		otherBody.code = "otherRootBody();";
		const startRoot = new OnProgramStartNode();
		const startBody = new TestStatementNode();
		startBody.code = "startRootBody();";

		const graph = makeGraph(otherRoot, otherBody, startRoot, startBody);
		otherRoot.connect(0, otherBody, 0);
		startRoot.connect(0, startBody, 0);

		const { code } = generator.graphToCode(graph);

		expect(code.indexOf("// Program Start")).toBeLessThan(
			code.indexOf("testRoot(async () => {"),
		);
		expect(code).toContain("startRootBody();");
		expect(code).toContain("otherRootBody();");
	});

	it("indents the body of a root that enables exec indentation", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(
			generator,
			OnProgramStartNode,
			TestEventRoot,
			TestStatementNode,
		);

		const startRoot = new OnProgramStartNode();
		const eventRoot = new TestEventRoot();
		const body = new TestStatementNode();
		body.code = "eventBody();";
		const graph = makeGraph(startRoot, eventRoot, body);
		eventRoot.connect(0, body, 0);

		const { code } = generator.graphToCode(graph);

		expect(code).toContain("onTestEvent(async () => {\n\teventBody();\n});");
	});

	it("skips a root without a registered generator", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode);

		const startRoot = new OnProgramStartNode();
		const unregisteredRoot = new UnregisteredRootNode();

		const { code } = generator.graphToCode(
			makeGraph(startRoot, unregisteredRoot),
		);

		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining("Unregistered Root"),
		);
		expect(code).toContain("// Program Start");
		expect(code).not.toContain("unregisteredRoot();");
	});

	it("always emits Guilds and discord.js for a minimal graph", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode);

		const root = new OnProgramStartNode();
		const result = generator.graphToCode(makeGraph(root));
		const meta = JSON.parse(result.meta);

		expect(result.intents).toEqual([GUILDS_INTENT]);
		expect(meta.dependencies).toEqual({ "discord.js": "^14" });
	});

	it("formats every intent for the generated intent array", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([], ["MessageContent"]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const { intents } = generator.graphToCode(graph);

		expect(intents).toContain("\tDisflowDJS.GatewayIntentBits.MessageContent");
	});

	it("collects intents from a disconnected root", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestIntentRoot);

		const startRoot = new OnProgramStartNode();
		const intentRoot = new TestIntentRoot();

		const { intents } = generator.graphToCode(makeGraph(startRoot, intentRoot));

		expect(intents).toContain("\tDisflowDJS.GatewayIntentBits.MessageContent");
	});

	it("deduplicates intents across nodes", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const first = new TestImportNode([], ["MessageContent"]);
		const second = new TestImportNode([], ["MessageContent"]);
		const graph = makeGraph(root, first, second);
		root.connect(0, first, 0);
		first.connect(0, second, 0);

		const { intents } = generator.graphToCode(graph);

		expect(
			intents.filter((intent) => intent.endsWith(".MessageContent")),
		).toHaveLength(1);
	});

	// Regression: a node that also requires Guilds must not duplicate it.
	it("keeps Guilds unique when a node requires it", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([], ["Guilds"]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const { intents } = generator.graphToCode(graph);

		expect(intents.filter((intent) => intent === GUILDS_INTENT)).toHaveLength(
			1,
		);
	});

	it("emits imports and filters Node built-ins from dependencies", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([
			{
				type: ImportType.Default,
				module: "foo",
				from: "foo",
				packageVersion: "^1.0.0",
			},
			{
				type: ImportType.Everything,
				module: "fs",
				from: "node:fs",
				packageVersion: "*",
				isFromNodeJS: true,
			},
		]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const result = generator.graphToCode(graph);
		const meta = JSON.parse(result.meta);

		expect(result.code).toContain('import foo from "foo";');
		expect(result.code).toContain('import * as fs from "node:fs";');
		expect(meta.dependencies).toMatchObject({ foo: "^1.0.0" });
		expect(meta.dependencies).not.toHaveProperty("fs");
		expect(meta.dependencies).not.toHaveProperty("node:fs");
	});

	it("extracts scoped package names into dependencies", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([
			{
				type: ImportType.Object,
				module: ["Thing"],
				from: "@scope/pkg/subpath",
				packageVersion: "^3.0.0",
			},
		]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const meta = JSON.parse(generator.graphToCode(graph).meta);

		expect(meta.dependencies).toHaveProperty("@scope/pkg", "^3.0.0");
	});

	it("pins discord.js to ^14 even when a node declares another version", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([
			{
				type: ImportType.Default,
				module: "DisFlowDJS",
				from: "discord.js",
				packageVersion: "^13.0.0",
			},
		]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const meta = JSON.parse(generator.graphToCode(graph).meta);

		expect(meta.dependencies["discord.js"]).toBe("^14");
	});

	it("assembles imports, initialisers, roots and cleanups in order", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([
			{
				type: ImportType.Default,
				module: "foo",
				from: "foo",
				packageVersion: "^1.0.0",
				initialiser: "const foo = init();",
				cleanup: "foo.close();",
			},
		]);
		const graph = makeGraph(root, node);
		root.connect(0, node, 0);

		const { code } = generator.graphToCode(graph);

		const positions = {
			importStart: code.indexOf(
				"// ------------ START DISFLOW IMPORT STATEMENTS ------------",
			),
			importStatement: code.indexOf('import foo from "foo";'),
			initialiser: code.indexOf("const foo = init();"),
			programStart: code.indexOf("// Program Start"),
			nodeCode: code.indexOf("imported();"),
			cleanup: code.indexOf("foo.close();"),
		};

		for (const [name, position] of Object.entries(positions)) {
			expect(position, `${name} should be emitted`).toBeGreaterThanOrEqual(0);
		}

		expect(positions.importStart).toBeLessThan(positions.importStatement);
		expect(positions.importStatement).toBeLessThan(positions.initialiser);
		expect(positions.initialiser).toBeLessThan(positions.programStart);
		expect(positions.programStart).toBeLessThan(positions.nodeCode);
		expect(positions.nodeCode).toBeLessThan(positions.cleanup);
	});

	it("deduplicates initialisers and cleanups", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const first = new TestImportNode([
			{
				type: ImportType.Default,
				module: "first",
				from: "first-package",
				packageVersion: "^1.0.0",
				initialiser: "const shared = init();",
				cleanup: "shared.close();",
			},
		]);
		const second = new TestImportNode([
			{
				type: ImportType.Default,
				module: "second",
				from: "second-package",
				packageVersion: "^1.0.0",
				initialiser: "const shared = init();",
				cleanup: "shared.close();",
			},
		]);
		const graph = makeGraph(root, first, second);
		root.connect(0, first, 0);
		first.connect(0, second, 0);

		const { code } = generator.graphToCode(graph);

		expect(code.split("const shared = init();")).toHaveLength(2);
		expect(code.split("shared.close();")).toHaveLength(2);
	});

	it("emits an import block even when there are no imports", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode);

		const root = new OnProgramStartNode();
		const { code } = generator.graphToCode(makeGraph(root));

		const start = code.indexOf(
			"// ------------ START DISFLOW IMPORT STATEMENTS ------------",
		);
		const end = code.indexOf(
			"// ------------ END DISFLOW IMPORT STATEMENTS ------------",
		);

		expect(start).toBeGreaterThanOrEqual(0);
		expect(end).toBeGreaterThan(start);
	});

	it("is repeatable for the same graph", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestPrintNode, TestValueNode);

		const root = new OnProgramStartNode();
		const print = new TestPrintNode();
		const value = new TestValueNode();
		const graph = makeGraph(root, print, value);
		root.connect(0, print, 0);
		value.connect(0, print, 1);

		const first = generator.graphToCode(graph);
		const second = generator.graphToCode(graph);

		expect(second).toEqual(first);
	});

	it("does not reuse cached code across graphs", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestPrintNode, TestValueNode);

		const firstRoot = new OnProgramStartNode();
		const firstPrint = new TestPrintNode();
		const firstValue = new TestValueNode();
		firstValue.value = "1";
		const firstGraph = makeGraph(firstRoot, firstPrint, firstValue);
		firstRoot.connect(0, firstPrint, 0);
		firstValue.connect(0, firstPrint, 1);

		const secondRoot = new OnProgramStartNode();
		const secondPrint = new TestPrintNode();
		const secondValue = new TestValueNode();
		secondValue.value = "2";
		const secondGraph = makeGraph(secondRoot, secondPrint, secondValue);
		secondRoot.connect(0, secondPrint, 0);
		secondValue.connect(0, secondPrint, 1);

		generator.graphToCode(firstGraph);
		const { code } = generator.graphToCode(secondGraph);

		expect(code).toContain("console.log(2);");
		expect(code).not.toContain("console.log(1);");
	});

	it("skips imports and intents from disconnected ghost nodes", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const ghost = new TestImportNode(
			[
				{
					type: ImportType.Default,
					module: "ghost",
					from: "ghost-package",
					packageVersion: "^1.0.0",
				},
			],
			["MessageContent"],
		);
		const graph = makeGraph(root, ghost);

		const { code, intents } = generator.graphToCode(graph);

		expect(code).not.toContain('from "ghost-package"');
		expect(intents).not.toContain(
			"\tDisflowDJS.GatewayIntentBits.MessageContent",
		);
	});

	it("collects imports from connected but unreachable nodes (current behaviour)", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(
			generator,
			OnProgramStartNode,
			TestImportNode,
			TestStatementNode,
		);

		const root = new OnProgramStartNode();
		const node = new TestImportNode([
			{
				type: ImportType.Default,
				module: "unreachable",
				from: "unreachable-package",
				packageVersion: "^1.0.0",
			},
		]);
		const other = new TestStatementNode();
		const graph = makeGraph(root, node, other);
		node.connect(0, other, 0);

		const { code } = generator.graphToCode(graph);

		// Ghost detection is connectivity-based, not reachability-based.
		expect(code).toContain('import unreachable from "unreachable-package";');
		expect(code).not.toContain("imported();");
	});
});
