import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { jsonOrNull } from "../helpers";

/** Deletes a webhook. `Webhook#delete` accepts an optional audit log reason. */
export class DeleteWebhook extends BaseNode {
	static title = "Delete Webhook";
	static category = "Webhooks";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("Webhook", FlowIOTypes.Object);

		this.addProperty("reason", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Reason (optional)",
			"",
			(value: string) => {
				this.properties.reason = value;
			},
			{ property: "reason" },
		);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[1].link == null) {
			return "// Connect a webhook to Delete Webhook.";
		}

		const webhook = generator.valueToCode(this, 1);
		const reason = jsonOrNull(this.properties.reason);

		return `await ${webhook}.delete(${reason ?? ""});`;
	}
}
