import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";
import { validateRegex } from "./regex";

/**
 * Replaces every regular expression match.
 *
 * Replacement strings support `$1`, `$&` and the other
 * `String.prototype.replace` tokens. Use the `g` flag to replace all matches.
 */
export class RegexReplace extends BaseNode {
	static title = "Regex Replace";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);
		this.addInput("Pattern", FlowIOTypes.String);
		this.addInput("Replacement", FlowIOTypes.String);
		this.addInput("Flags", FlowIOTypes.String);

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

		this.addProperty("pattern", "\\s+", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Pattern",
			"\\s+",
			(value: string) => {
				this.properties.pattern = value;
			},
			{ property: "pattern" },
		);

		this.addProperty("replacement", " ", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Replacement",
			" ",
			(value: string) => {
				this.properties.replacement = value;
			},
			{ property: "replacement" },
		);

		this.addProperty("flags", "g", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Flags",
			"g",
			(value: string) => {
				this.properties.flags = value;
			},
			{ property: "flags" },
		);

		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		const patternLinked = this.inputs[1].link != null;
		const flagsLinked = this.inputs[3].link != null;

		if (!patternLinked && !flagsLinked) {
			const error = validateRegex(
				String(this.properties.pattern ?? ""),
				String(this.properties.flags ?? ""),
			);

			if (error) return `// Invalid regex: ${error}`;
		}

		const text = inputOrString(generator, this, 0, "text");
		const pattern = inputOrString(generator, this, 1, "pattern");
		const replacement = inputOrString(generator, this, 2, "replacement");
		const flags = inputOrString(generator, this, 3, "flags");

		return `(${text}).replace(new RegExp(${pattern}, ${flags}), ${replacement})`;
	}
}
