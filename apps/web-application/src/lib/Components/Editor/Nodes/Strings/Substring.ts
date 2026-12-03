import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber, inputOrString } from "../helpers";

/**
 * Extracts part of a string with `String.prototype.slice`.
 *
 * `start` may be negative (counts from the end). `length` is optional: when it
 * is left at 0 and nothing is connected, the rest of the string is returned.
 */
export class Substring extends BaseNode {
	static title = "Substring";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);
		this.addInput("Start", FlowIOTypes.Number);
		this.addInput("Length", FlowIOTypes.Number);

		this.addProperty("text", "Your Text", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Text",
			"Your Text",
			(value: string) => {
				this.properties.text = value;
			},
			{ property: "text" },
		);

		this.addProperty("start", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Start",
			0,
			(value: number) => {
				this.properties.start = value;
			},
			{ property: "start" },
		);

		this.addProperty("length", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Length (0 = rest)",
			0,
			(value: number) => {
				this.properties.length = value;
			},
			{ property: "length" },
		);

		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		const text = inputOrString(generator, this, 0, "text");
		const start = inputOrNumber(generator, this, 1, "start");
		const hasLength =
			this.inputs[2].link != null || Number(this.properties.length) > 0;

		if (!hasLength) {
			return `((disflowText, disflowStart) => disflowText.slice(disflowStart))((${text}), (${start}))`;
		}

		const length = inputOrNumber(generator, this, 2, "length");

		return `((disflowText, disflowStart, disflowLength) => disflowText.slice(disflowStart, disflowStart + disflowLength))((${text}), (${start}), (${length}))`;
	}
}
