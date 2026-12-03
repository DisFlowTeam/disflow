import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

const MODES = {
	"Truthy value": "truthy",
	"Parse text": "parse",
} as const;

const TRUE_WORDS = ['"true"', '"1"', '"yes"', '"on"'];

/**
 * Converts a value to a boolean.
 *
 * "Truthy value" uses JavaScript truthiness, where any non-empty string is
 * true (including `"false"`). "Parse text" is the safer option for text
 * coming from messages or environment variables.
 */
export class ToBoolean extends BaseNode {
	static title = "To Boolean";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("Value", FlowIOTypes.Any);

		this.addProperty("mode", "Truthy value", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Mode",
			"Truthy value",
			(value: string) => {
				this.properties.mode = value;
			},
			{ property: "mode", values: Object.keys(MODES) },
		);

		this.addOutput("Boolean", FlowIOTypes.Boolean);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) return "false";

		const value = generator.valueToCode(this, 0);

		if (this.properties.mode === "Parse text") {
			return `((disflowValue) => [${TRUE_WORDS.join(", ")}].includes(String(disflowValue).trim().toLowerCase()))((${value}))`;
		}

		return `Boolean(${value})`;
	}
}
