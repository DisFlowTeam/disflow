import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrTextOrNull, jsonOrNull } from "../helpers";

/**
 * Edits a webhook's name or avatar. Empty widgets leave the field unchanged.
 *
 * `avatar` accepts a URL, local path or base64 data, matching discord.js
 * `WebhookEditOptions.avatar`.
 */
export class EditWebhook extends BaseNode {
	static title = "Edit Webhook";
	static category = "Webhooks";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("Webhook", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);
		this.addInput("Avatar URL", FlowIOTypes.String);

		this.addProperty("name", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addProperty("avatarUrl", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Avatar URL",
			"",
			(value: string) => {
				this.properties.avatarUrl = value;
			},
			{ property: "avatarUrl" },
		);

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
			return "// Connect a webhook to Edit Webhook.";
		}

		const name = inputOrTextOrNull(generator, this, 2, "name");
		const avatar = inputOrTextOrNull(generator, this, 3, "avatarUrl");
		const reason = jsonOrNull(this.properties.reason);

		const fields: string[] = [];

		if (name) fields.push(`name: ${name}`);
		if (avatar) fields.push(`avatar: ${avatar}`);
		if (reason) fields.push(`reason: ${reason}`);

		if (fields.length === 0) {
			return "// Set a name or avatar for Edit Webhook.";
		}

		const webhook = generator.valueToCode(this, 1);

		return `await ${webhook}.edit({\n${fields
			.map((field) => `\t${field},`)
			.join("\n")}\n});`;
	}
}
