import { LiteGraph } from "litegraph.js";
import { describe, expect, it } from "vitest";
import { BaseGenerator, FlowIOTypes, JavaScriptGenerator } from "../src/index";
import {
	makeGraph,
	registerNodes,
	TestMultiLinkNode,
	TestPrintNode,
	TestRootNode,
	TestStatementNode,
	TestValueNode,
	UnregisteredNode,
} from "./fixtures";

describe("BaseGenerator", () => {
	it("recognises the supported execution pin types", () => {
		expect(BaseGenerator.isExecutionPin(FlowIOTypes.Flow)).toBe(true);
		expect(BaseGenerator.isExecutionPin(-1)).toBe(true);
		expect(BaseGenerator.isExecutionPin(LiteGraph.ACTION)).toBe(true);
		expect(BaseGenerator.isExecutionPin(LiteGraph.EVENT)).toBe(true);
	});

	it("does not recognise data pin types as execution pins", () => {
		expect(BaseGenerator.isExecutionPin("string")).toBe(false);
		expect(BaseGenerator.isExecutionPin("number")).toBe(false);
		expect(BaseGenerator.isExecutionPin("*")).toBe(false);
		expect(BaseGenerator.isExecutionPin(0)).toBe(false);
	});

	it("indents every line, including empty lines", () => {
		const generator = new JavaScriptGenerator();

		expect(generator.indent("a\n\nb")).toBe("\ta\n\t\n\tb");
	});

	it("returns null from getExecOutputNode for a root output named Start", () => {
		const generator = new JavaScriptGenerator();
		const root = new TestRootNode();
		const next = new TestStatementNode();
		makeGraph(root, next);
		root.connect(0, next, 0);

		expect(generator.getExecOutputNode(root)).toBeNull();
	});

	it("returns the node connected to the output named Exec", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(first, second);
		first.connect(0, second, 0);

		expect(generator.getExecOutputNode(first)).toBe(second);
	});

	it("returns null when the Exec output is not connected", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		makeGraph(node);

		expect(generator.getExecOutputNode(node)).toBeNull();
	});

	it("returns the first node when an Exec output has several links", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestMultiLinkNode, TestStatementNode);

		const first = new TestStatementNode();
		const second = new TestStatementNode();
		const multi = new TestMultiLinkNode();
		makeGraph(multi, first, second);
		multi.connect(0, first, 0);
		multi.connect(0, second, 0);

		expect(generator.getExecOutputNode(multi)).toBe(first);
	});

	it("collects connected data inputs and ignores exec pins", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestValueNode, TestPrintNode);

		const value = new TestValueNode();
		const print = new TestPrintNode();
		makeGraph(value, print);
		value.connect(0, print, 1);

		const inputs = generator.getInputNodesFromNode(print);

		expect(inputs).toHaveLength(1);
		expect(inputs[0].node).toBe(value);
		expect(inputs[0].input.name).toBe("Value");
	});

	it("reports whether a node is registered", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		expect(generator.hasGenerator(new TestStatementNode())).toBe(true);
		expect(generator.hasGenerator(new UnregisteredNode())).toBe(false);
	});

	it("executes the registered generator function", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		node.code = "registered();";

		expect(generator.executeGeneratorFunction(node)).toBe("registered();");
	});

	it("returns undefined for an unregistered generator function", () => {
		const generator = new JavaScriptGenerator();

		expect(generator.executeGeneratorFunction(new UnregisteredNode())).toBe(
			undefined,
		);
	});

	it("reports a node with a connected output as not being a ghost", () => {
		const generator = new JavaScriptGenerator();
		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(first, second);
		first.connect(0, second, 0);

		expect(generator.isGhostNode(first)).toBe(false);
	});

	it("reports a node with a connected input as not being a ghost", () => {
		const generator = new JavaScriptGenerator();
		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(first, second);
		first.connect(0, second, 0);

		expect(generator.isGhostNode(second)).toBe(false);
	});

	it("reports a fully disconnected node as a ghost", () => {
		const generator = new JavaScriptGenerator();

		expect(generator.isGhostNode(new TestStatementNode())).toBe(true);
	});
});
