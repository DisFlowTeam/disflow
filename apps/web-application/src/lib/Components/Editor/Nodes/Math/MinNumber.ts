import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber } from "../helpers";

/** Returns the smaller of two numbers. */
export class MinNumber extends BaseNode {
	static title = "Min Number";
	static category = "Maths";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Maths);

		this.addInput("A", FlowIOTypes.Number);
		this.addInput("B", FlowIOTypes.Number);

		this.addProperty("a", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"A",
			0,
			(value: number) => {
				this.properties.a = value;
			},
			{ property: "a" },
		);

		this.addProperty("b", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"B",
			0,
			(value: number) => {
				this.properties.b = value;
			},
			{ property: "b" },
		);

		this.addOutput("Number", FlowIOTypes.Number);
	}

	nodeToCode(generator: BaseGenerator): string {
		const a = inputOrNumber(generator, this, 0, "a");
		const b = inputOrNumber(generator, this, 1, "b");

		return `Math.min(${a}, ${b})`;
	}
}
