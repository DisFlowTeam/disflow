import { LiteGraph } from "litegraph.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	FlowIOTypes,
	GenerationError,
	GenerationErrorType,
	ImportType,
	JavaScriptGenerator,
} from "../src/index";
import {
	makeGraph,
	registerNodes,
	TestDualExecNode,
	TestImportNode,
	TestMultiLinkNode,
	TestPlainRootNode,
	TestPrintNode,
	TestRootNode,
	TestStatementNode,
	TestValueNode,
	UnregisteredNode,
} from "./fixtures";

describe("BaseNode", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});

	it("adds implicit Exec input and output at index 0 for flow nodes", () => {
		const node = new TestStatementNode();

		expect(node.inputs).toHaveLength(1);
		expect(node.outputs).toHaveLength(1);

		expect(node.inputs[0].name).toBe("Exec");
		expect(node.inputs[0].type).toBe(FlowIOTypes.Flow);
		expect(node.outputs[0].name).toBe("Exec");
		expect(node.outputs[0].type).toBe(FlowIOTypes.Flow);
	});

	it("does not add implicit Exec slots for noFlows nodes", () => {
		const node = new TestValueNode();

		expect(node.inputs).toHaveLength(0);
		expect(node.outputs).toHaveLength(1);
		expect(node.outputs[0].name).toBe("Value");
	});

	it("places slots declared in onBuild after the implicit Exec slots", () => {
		const node = new TestPrintNode();

		expect(node.inputs[0].name).toBe("Exec");
		expect(node.inputs[1].name).toBe("Value");
	});

	it("copies the static title and category onto the instance", () => {
		const node = new TestPrintNode();

		expect(node.title).toBe("Test Print");
		expect(node.category).toBe("Test");
		expect(node.buildReferenceName()).toBe("Test/Test Print");
	});

	it("builds the same reference name from the static and instance APIs", () => {
		expect(TestPrintNode.buildReferenceName()).toBe("Test/Test Print");
		expect(new TestPrintNode().buildReferenceName()).toBe(
			TestPrintNode.buildReferenceName(),
		);
	});

	it("sets the node colour and an alpha-suffixed background colour", () => {
		const node = new TestStatementNode();

		node.setNodeColor("#123456");

		expect(node.color).toBe("#123456");
		expect(node.bgcolor).toBe("#123456BB");
	});

	it("deduplicates intents on a single node", () => {
		const node = new TestImportNode();

		node.addIntent("MessageContent");
		node.addIntent("MessageContent");

		expect(node.requiredIntents).toEqual(["MessageContent"]);
	});

	it("stores an import with a stable import id", () => {
		const node = new TestImportNode();

		node.addImport({
			type: ImportType.Object,
			module: ["Z", "A"],
			from: "some-package",
			packageVersion: "^1.0.0",
		});

		const declarations = [...node.imports];

		expect(declarations).toHaveLength(1);
		expect(declarations[0].importId).toBe("[A|Z]@some-package");
	});

	it("registers a node with the generator and dispatches nodeToCode", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		node.code = "custom();";

		expect(generator.hasGenerator(node)).toBe(true);
		expect(generator.executeGeneratorFunction(node)).toBe("custom();");
	});

	it("replaces the previous link on an exec output", () => {
		const first = new TestStatementNode();
		const second = new TestStatementNode();
		const third = new TestStatementNode();
		makeGraph(first, second, third);

		expect(first.connect(0, second, 0)).toBeTruthy();
		expect(first.connect(0, third, 0)).toBeTruthy();

		expect(first.getOutputInfo(0)?.links).toHaveLength(1);
		expect(first.getOutputNodes(0)).toEqual([third]);
	});

	it("allows multiple links on a data output", () => {
		const value = new TestValueNode();
		const first = new TestPrintNode();
		const second = new TestPrintNode();
		makeGraph(value, first, second);

		expect(value.connect(0, first, 1)).toBeTruthy();
		expect(value.connect(0, second, 1)).toBeTruthy();

		expect(value.getOutputInfo(0)?.links).toHaveLength(2);
		expect(value.getOutputNodes(0)).toEqual([first, second]);
	});

	it("marks execution slots with the arrow shape", () => {
		const node = new TestPrintNode();

		expect(node.inputs[0].shape).toBe(LiteGraph.ARROW_SHAPE);
		expect(node.outputs[0].shape).toBe(LiteGraph.ARROW_SHAPE);
	});

	it("puts a noFlows root output at index 0", () => {
		const root = new TestRootNode();

		expect(root.inputs).toHaveLength(0);
		expect(root.outputs[0].name).toBe("Start");
		expect(root.outputs[0].type).toBe(FlowIOTypes.Flow);
	});

	it("keeps the implicit Exec slot when a root does not set noFlows", () => {
		const root = new TestPlainRootNode();

		expect(root.outputs[0].name).toBe("Exec");
		expect(root.outputs[0].type).toBe(FlowIOTypes.Flow);
		expect(root.outputs[1].name).toBe("Start");
	});

	it("does not register unregistered nodes", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		expect(generator.hasGenerator(new UnregisteredNode())).toBe(false);
		expect(generator.executeGeneratorFunction(new UnregisteredNode())).toBe(
			undefined,
		);
	});

	it("builds a dual-exec fixture that can receive a second flow link", () => {
		const node = new TestDualExecNode();

		expect(node.inputs[0].name).toBe("Exec");
		expect(node.inputs[1].name).toBe("Loop");
		expect(node.inputs[1].type).toBe(FlowIOTypes.Flow);
	});

	it("builds a multi-link fixture that bypasses the single-link rule", () => {
		const node = new TestMultiLinkNode();
		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(node, first, second);

		expect(node.connect(0, first, 0)).toBeTruthy();
		expect(node.connect(0, second, 0)).toBeTruthy();
		expect(node.getOutputInfo(0)?.links).toHaveLength(2);
	});

	it("keeps GenerationError type information", () => {
		const arbitrary = new GenerationError("arbitrary");
		const circular = new GenerationError(
			"circular",
			GenerationErrorType.CircularDependency,
		);

		expect(arbitrary.errorType).toBe(GenerationErrorType.Arbitrary);
		expect(circular.errorType).toBe(GenerationErrorType.CircularDependency);
	});
});
