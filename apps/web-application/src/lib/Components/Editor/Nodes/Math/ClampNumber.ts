import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber } from "../helpers";

/** Constrains a number to the inclusive range between min and max. */
export class ClampNumber extends BaseNode {
	static title = "Clamp Number";
	static category = "Maths";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Maths);

		this.addInput("Number", FlowIOTypes.Number);
		this.addInput("Min", FlowIOTypes.Number);
		this.addInput("Max", FlowIOTypes.Number);

		this.addProperty("number", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Number",
			0,
			(value: number) => {
				this.properties.number = value;
			},
			{ property: "number" },
		);

		this.addProperty("min", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Min",
			0,
			(value: number) => {
				this.properties.min = value;
			},
			{ property: "min" },
		);

		this.addProperty("max", 100, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Max",
			100,
			(value: number) => {
				this.properties.max = value;
			},
			{ property: "max" },
		);

		this.addOutput("Number", FlowIOTypes.Number);
	}

	nodeToCode(generator: BaseGenerator): string {
		const number = inputOrNumber(generator, this, 0, "number");
		const min = inputOrNumber(generator, this, 1, "min");
		const max = inputOrNumber(generator, this, 2, "max");

		return `Math.min(Math.max(${number}, ${min}), ${max})`;
	}
}
