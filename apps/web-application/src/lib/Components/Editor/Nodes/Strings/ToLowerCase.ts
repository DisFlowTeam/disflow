import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

/** Converts a string to lower case. */
export class ToLowerCase extends BaseNode {
	static title = "To Lower Case";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);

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

		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		const text = inputOrString(generator, this, 0, "text");

		return `(${text}).toLowerCase()`;
	}
}
