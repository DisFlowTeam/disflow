import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrText } from "../helpers";

/**
 * Reads a variable from the generated bot's environment.
 *
 * The generated `index.js` calls `process.loadEnvFile()` before login, so the
 * variables created in the Variables dashboard are available here. Values are
 * always strings; use a Convert node when a number or boolean is needed.
 *
 * The name is looked up with bracket access so names that are not valid
 * identifiers (or that come from an input) still work.
 */
export class GetEnvironmentVariable extends BaseNode {
	static title = "Get Environment Variable";
	static category = "Variables";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Variables);

		this.addInput("Name", FlowIOTypes.String);

		this.addProperty("name", "MY_VARIABLE", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"MY_VARIABLE",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addProperty("fallback", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Fallback (optional)",
			"",
			(value: string) => {
				this.properties.fallback = value;
			},
			{ property: "fallback" },
		);

		this.addOutput("Value", FlowIOTypes.Any);
	}

	nodeToCode(generator: BaseGenerator): string {
		const name = inputOrText(generator, this, 0, "name");
		const fallback = String(this.properties.fallback ?? "").trim();
		const value = `process.env[${name}]`;

		return fallback.length > 0
			? `(${value} ?? ${JSON.stringify(fallback)})`
			: value;
	}
}
