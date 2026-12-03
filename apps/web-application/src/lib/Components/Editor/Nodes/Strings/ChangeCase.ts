import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

const MODES = {
	Uppercase: "toUpperCase",
	Lowercase: "toLowerCase",
	"Capitalize first": "capitalize",
} as const;

/** Changes the case of a string. */
export class ChangeCase extends BaseNode {
	static title = "Change Case";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);

		this.addProperty("text", "your text", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Text",
			"your text",
			(value: string) => {
				this.properties.text = value;
			},
			{ property: "text" },
		);

		this.addProperty("mode", "Uppercase", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Case",
			"Uppercase",
			(value: string) => {
				this.properties.mode = value;
			},
			{ property: "mode", values: Object.keys(MODES) },
		);

		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		const text = inputOrString(generator, this, 0, "text");
		const mode =
			MODES[this.properties.mode as keyof typeof MODES] ?? MODES.Uppercase;

		if (mode === "capitalize") {
			return `(${text}).replace(/^./, (character) => character.toUpperCase())`;
		}

		return `(${text}).${mode}()`;
	}
}
