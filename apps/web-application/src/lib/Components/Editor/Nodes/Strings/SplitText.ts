import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

/**
 * Splits text into a list.
 *
 * An empty separator splits into individual characters, matching
 * `String.prototype.split`.
 */
export class SplitText extends BaseNode {
	static title = "Split Text";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);
		this.addInput("Separator", FlowIOTypes.String);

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

		this.addProperty("separator", ",", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Separator",
			",",
			(value: string) => {
				this.properties.separator = value;
			},
			{ property: "separator" },
		);

		this.addOutput("List", FlowIOTypes.Array);
	}

	nodeToCode(generator: BaseGenerator): string {
		const text = inputOrString(generator, this, 0, "text");
		const separator = inputOrString(generator, this, 1, "separator");

		return `(${text}).split(${separator})`;
	}
}
