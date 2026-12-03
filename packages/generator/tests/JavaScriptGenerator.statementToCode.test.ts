import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	GenerationError,
	GenerationErrorType,
	JavaScriptConstantStrings,
	JavaScriptGenerator,
} from "../src/index";
import {
	makeGraph,
	registerNodes,
	TestMultiLinkNode,
	TestStatementNode,
	TestValueNode,
	TestWrapperNode,
	UnregisteredNode,
} from "./fixtures";

describe("JavaScriptGenerator#statementToCode", () => {
	let warn: ReturnType<typeof vi.spyOn>;

	beforeEach(() => {
		warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("returns the no-op marker for an unconnected exec output", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		makeGraph(node);

		expect(generator.statementToCode(node, 0)).toBe(
			JavaScriptConstantStrings.NoOp,
		);
		expect(warn).toHaveBeenCalled();
	});

	it("returns the no-op marker for a non-flow output", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestValueNode);

		const node = new TestValueNode();
		makeGraph(node);

		expect(generator.statementToCode(node, 0)).toBe(
			JavaScriptConstantStrings.NoOp,
		);
		expect(warn).toHaveBeenCalled();
	});

	it("returns the no-op marker for an output index that does not exist", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		makeGraph(node);

		expect(generator.statementToCode(node, 99)).toBe(
			JavaScriptConstantStrings.NoOp,
		);
		expect(warn).toHaveBeenCalled();
	});

	it("returns the no-op marker when the first downstream node is unregistered", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const node = new TestStatementNode();
		const unregistered = new UnregisteredNode();
		makeGraph(node, unregistered);
		node.connect(0, unregistered, 0);

		expect(generator.statementToCode(node, 0)).toBe(
			JavaScriptConstantStrings.NoOp,
		);
		expect(warn).toHaveBeenCalled();
	});

	it("walks a linear exec chain in order", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const first = new TestStatementNode();
		first.indentExecutionFlow(false);
		const second = new TestStatementNode();
		const third = new TestStatementNode();
		first.code = "first();";
		second.code = "second();";
		third.code = "third();";
		makeGraph(first, second, third);
		first.connect(0, second, 0);
		second.connect(0, third, 0);

		expect(generator.statementToCode(first, 0)).toBe("second();\nthird();");
	});

	it("does not emit the starting node's own code", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const first = new TestStatementNode();
		first.indentExecutionFlow(false);
		const second = new TestStatementNode();
		first.code = "first();";
		second.code = "second();";
		makeGraph(first, second);
		first.connect(0, second, 0);

		const code = generator.statementToCode(first, 0);

		expect(code).toBe("second();");
		expect(code).not.toContain("first();");
	});

	it("indents the body when indentExec is enabled", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode, TestWrapperNode);

		const wrapper = new TestWrapperNode();
		const body = new TestStatementNode();
		body.code = "body();";
		makeGraph(wrapper, body);
		wrapper.connect(1, body, 0);

		expect(generator.statementToCode(wrapper, 1)).toBe("\tbody();");
	});

	it("does not indent the body when indentExec is disabled", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode, TestWrapperNode);

		const wrapper = new TestWrapperNode();
		wrapper.indentExecutionFlow(false);
		const body = new TestStatementNode();
		body.code = "body();";
		makeGraph(wrapper, body);
		wrapper.connect(1, body, 0);

		expect(generator.statementToCode(wrapper, 1)).toBe("body();");
	});

	it("trims trailing whitespace from the generated branch", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode, TestWrapperNode);

		const wrapper = new TestWrapperNode();
		wrapper.indentExecutionFlow(false);
		const body = new TestStatementNode();
		body.code = "body();\n\n";
		makeGraph(wrapper, body);
		wrapper.connect(1, body, 0);

		expect(generator.statementToCode(wrapper, 1)).toBe("body();");
	});

	it("returns the no-op marker for an ambiguous exec output", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestMultiLinkNode, TestStatementNode);

		const node = new TestMultiLinkNode();
		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(node, first, second);
		node.connect(0, first, 0);
		node.connect(0, second, 0);

		expect(node.getOutputInfo(0)?.links).toHaveLength(2);
		expect(generator.statementToCode(node, 0)).toBe(
			JavaScriptConstantStrings.NoOp,
		);
		expect(warn).toHaveBeenCalled();
	});

	it("throws a CircularDependency error for an exec cycle", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const first = new TestStatementNode();
		const second = new TestStatementNode();
		makeGraph(first, second);
		first.connect(0, second, 0);
		second.connect(0, first, 0);

		let thrown: unknown;

		try {
			generator.statementToCode(first, 0);
		} catch (error) {
			thrown = error;
		}

		expect(thrown).toBeInstanceOf(GenerationError);
		expect((thrown as GenerationError).errorType).toBe(
			GenerationErrorType.CircularDependency,
		);
	});

	// Regression: an unregistered node must not be revisited as a false cycle.
	it("continues past an unregistered node in the middle of an exec chain", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, TestStatementNode);

		const first = new TestStatementNode();
		first.code = "first();";
		const second = new TestStatementNode();
		second.code = "second();";
		const unregistered = new UnregisteredNode();
		const after = new TestStatementNode();
		after.code = "after();";
		makeGraph(first, second, unregistered, after);
		first.connect(0, second, 0);
		second.connect(0, unregistered, 0);
		unregistered.connect(0, after, 0);

		let code = "";

		expect(() => {
			code = generator.statementToCode(first, 0);
		}).not.toThrow();
		expect(code).toContain("second();");
		expect(code).toContain(JavaScriptConstantStrings.NoOp);
		expect(code).toContain("after();");
	});
});
