import type { LGraph } from "litegraph.js";
import { LGraph as Graph } from "litegraph.js";
import {
	type AllImportDeclaration,
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
	RootNode,
} from "../src/index";

/**
 * A no-flow node that emits a configurable JavaScript expression.
 */
export class TestValueNode extends BaseNode {
	static title = "Test Value";
	static category = "Test";
	static noFlows = true;

	value = "42";

	protected onBuild(): void {
		this.addOutput("Value", FlowIOTypes.Any);
	}

	nodeToCode(): string {
		return this.value;
	}
}

/**
 * A normal statement node with an implicit Exec input/output at index 0 and a
 * data input at index 1.
 */
export class TestPrintNode extends BaseNode {
	static title = "Test Print";
	static category = "Test";

	protected onBuild(): void {
		this.addInput("Value", FlowIOTypes.Any);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `console.log(${generator.valueToCode(this, 1)});`;
	}
}

/**
 * A plain statement node whose emitted code can be changed after construction.
 */
export class TestStatementNode extends BaseNode {
	static title = "Test Statement";
	static category = "Test";

	code = "statement();";

	protected onBuild(): void {
		// Intentionally empty: the implicit Exec slots are enough.
	}

	nodeToCode(): string {
		return this.code;
	}
}

/**
 * A no-flow node that walks up one data input.
 */
export class TestPassThroughNode extends BaseNode {
	static title = "Test Pass Through";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.addInput("In", FlowIOTypes.Any);
		this.addOutput("Out", FlowIOTypes.Any);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `pass(${generator.valueToCode(this, 0)})`;
	}
}

/**
 * A no-flow node with two data inputs, used to verify caching.
 */
export class TestTwoInputNode extends BaseNode {
	static title = "Test Two Input";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.addInput("A", FlowIOTypes.Any);
		this.addInput("B", FlowIOTypes.Any);
		this.addOutput("Out", FlowIOTypes.Any);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `${generator.valueToCode(this, 0)} + ${generator.valueToCode(this, 1)}`;
	}
}

/**
 * A no-flow node whose generator returns an empty string.
 */
export class TestEmptyNode extends BaseNode {
	static title = "Test Empty";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.addOutput("Out", FlowIOTypes.Any);
	}

	nodeToCode(): string {
		return "";
	}
}

/**
 * A root that does not indent its body (like OnProgramStartNode).
 */
export class TestRootNode extends RootNode {
	static title = "Test Root";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.indentExecutionFlow(false);
		this.addOutput("Start", FlowIOTypes.Flow);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `testRoot(async () => {\n${generator.statementToCode(this, 0)}\n});`;
	}
}

/**
 * A root that indents its body (like the Discord event roots).
 */
export class TestEventRoot extends RootNode {
	static title = "Test Event Root";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.indentExecutionFlow(true);
		this.addOutput("Run", FlowIOTypes.Flow);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `onTestEvent(async () => {\n${generator.statementToCode(this, 0)}\n});`;
	}
}

/**
 * A root that declares a required intent but has no connected body.
 */
export class TestIntentRoot extends RootNode {
	static title = "Test Intent Root";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.indentExecutionFlow(false);
		this.addOutput("Start", FlowIOTypes.Flow);
		this.addIntent("MessageContent");
	}

	nodeToCode(generator: BaseGenerator): string {
		return `onIntent(async () => {\n${generator.statementToCode(this, 0)}\n});`;
	}
}

/**
 * A root whose output is not named "Exec". Used to prove `getExecOutputNode`
 * does not treat every flow output as the default exec output.
 */
export class TestPlainRootNode extends RootNode {
	static title = "Test Plain Root";
	static category = "Test";

	// Deliberately does not override onBuild(), so RootNode.onBuild runs and
	// adds the "Start" flow output. noFlows is inherited as false.
	nodeToCode(): string {
		return "";
	}
}

/**
 * A normal node with a second flow input. This is needed to build a real exec
 * cycle: a node's first input is already occupied by the upstream link.
 */
export class TestDualExecNode extends BaseNode {
	static title = "Test Dual Exec";
	static category = "Test";

	protected onBuild(): void {
		this.addInput("Loop", FlowIOTypes.Flow);
	}

	nodeToCode(): string {
		return "dual();";
	}
}

/**
 * A node that allows several links on the same exec output, bypassing the
 * single-link rule in BaseNode#onConnectOutput.
 */
export class TestMultiLinkNode extends BaseNode {
	static title = "Test Multi Link";
	static category = "Test";

	protected onBuild(): void {
		// Intentionally empty.
	}

	onConnectOutput(_outputIndex: number, _inputType: string | number): boolean {
		return true;
	}

	nodeToCode(): string {
		return "multi();";
	}
}

/**
 * A node that is deliberately never registered with the generator.
 */
export class UnregisteredNode extends BaseNode {
	static title = "Unregistered";
	static category = "Test";

	protected onBuild(): void {
		this.addInput("Value", FlowIOTypes.Any);
	}

	nodeToCode(): string {
		return "unregistered();";
	}
}

/**
 * A root that is deliberately never registered with the generator.
 */
export class UnregisteredRootNode extends RootNode {
	static title = "Unregistered Root";
	static category = "Test";
	static noFlows = true;

	protected onBuild(): void {
		this.addOutput("Start", FlowIOTypes.Flow);
	}

	nodeToCode(): string {
		return "unregisteredRoot();";
	}
}

/**
 * A normal statement node that declares imports and intents from its
 * constructor, because BaseNode calls onBuild() before subclass fields exist.
 */
export class TestImportNode extends BaseNode {
	static title = "Test Import";
	static category = "Test";

	constructor(
		declarations: AllImportDeclaration[] = [],
		intents: string[] = [],
	) {
		super();

		for (const declaration of declarations) this.addImport(declaration);
		for (const intent of intents) this.addIntent(intent);
	}

	protected onBuild(): void {
		// Intentionally empty: the implicit Exec slots are enough.
	}

	nodeToCode(): string {
		return "imported();";
	}
}

/**
 * A statement node with an extra flow output to exercise branch indentation.
 */
export class TestWrapperNode extends BaseNode {
	static title = "Test Wrapper";
	static category = "Test";

	protected onBuild(): void {
		this.addOutput("Body", FlowIOTypes.Flow);
	}

	nodeToCode(generator: BaseGenerator): string {
		return `wrap(() => {\n${generator.statementToCode(this, 1)}\n});`;
	}
}

export function makeGraph(...nodes: BaseNode[]): LGraph {
	const graph = new Graph();

	for (const node of nodes) graph.add(node);

	return graph;
}

/**
 * Connect each node's default exec output to the next node's exec input.
 */
export function chainExec(...nodes: BaseNode[]): void {
	for (let index = 0; index < nodes.length - 1; index++) {
		nodes[index].connect(0, nodes[index + 1], 0);
	}
}

export function registerNodes(
	generator: BaseGenerator,
	...classes: (typeof BaseNode)[]
): void {
	for (const nodeClass of classes) nodeClass.forEngine(generator);
}
