import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";
import { validateRegex } from "./regex";

/**
 * Tests text against a regular expression and returns a boolean.
 *
 * The pattern and flags are passed to `new RegExp(pattern, flags)`.
 */
export class RegexMatch extends BaseNode {
	static title = "Regex Match";
	static category = "Text Tools";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);

		this.addInput("Text", FlowIOTypes.Any);
		this.addInput("Pattern", FlowIOTypes.String);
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

		this.addProperty("pattern", "\\w+", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Pattern",
			"\\w+",
			(value: string) => {
				this.properties.pattern = value;
			},
			{ property: "pattern" },
		);

		this.addProperty("flags", "i", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Flags",
			"i",
			(value: string) => {
				this.properties.flags = value;
			},
			{ property: "flags" },
		);

		this.addOutput("Matches", FlowIOTypes.Boolean);
	}

	nodeToCode(generator: BaseGenerator): string {
		const patternLinked = this.inputs[1].link != null;
		const flagsLinked = this.inputs[2].link != null;

		if (!patternLinked && !flagsLinked) {
			const error = validateRegex(
				String(this.properties.pattern ?? ""),
				String(this.properties.flags ?? ""),
			);

			if (error) return `// Invalid regex: ${error}`;
		}

		const text = inputOrString(generator, this, 0, "text");
		const pattern = inputOrString(generator, this, 1, "pattern");
		const flags = inputOrString(generator, this, 2, "flags");

		return `new RegExp(${pattern}, ${flags}).test(${text})`;
	}
}
