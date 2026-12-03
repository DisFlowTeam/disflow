import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

/**
 * Finds a channel webhook by name.
 *
 * `channel.fetchWebhooks()` performs the API request, so the result is fresh
 * even when the client cache has not been populated yet.
 */
export class FindWebhook extends BaseNode {
	static title = "Find Webhook";
	static category = "Webhooks";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("Channel", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);

		this.addProperty("name", "DisFlow", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"DisFlow",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addOutput("Webhook", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) {
			return "// Connect a channel to Find Webhook.";
		}

		const channel = generator.valueToCode(this, 0);
		const name = inputOrString(generator, this, 1, "name");

		return `(await ${channel}.fetchWebhooks()).find((webhook) => webhook.name === ${name})`;
	}
}
