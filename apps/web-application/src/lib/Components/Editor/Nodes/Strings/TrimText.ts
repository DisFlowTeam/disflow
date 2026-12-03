import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

const MODES = {
	Both: "trim",
	Start: "trimStart",
	End: "trimEnd",
} as const;

/** Removes whitespace from both ends of a string, or from one end only. */
export class TrimText extends BaseNode {
	static title = "Trim Text";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);

		this.addProperty("text", " Your Text ", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Text",
			" Your Text ",
			(value: string) => {
				this.properties.text = value;
			},
			{ property: "text" },
		);

		this.addProperty("mode", "Both", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Trim",
			"Both",
			(value: string) => {
				this.properties.mode = value;
			},
			{ property: "mode", values: Object.keys(MODES) },
		);

		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		const text = inputOrString(generator, this, 0, "text");
		const method =
			MODES[this.properties.mode as keyof typeof MODES] ?? MODES.Both;

		return `(${text}).${method}()`;
	}
}
