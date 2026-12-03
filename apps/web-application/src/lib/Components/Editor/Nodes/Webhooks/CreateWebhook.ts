import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrText, inputOrTextOrNull, jsonOrNull } from "../helpers";

/**
 * Creates an incoming webhook for a channel.
 *
 * `avatar` accepts a URL, local path or base64 data; discord.js resolves and
 * uploads it for you (`resolveImage` in DataResolver).
 */
export class CreateWebhook extends BaseNode {
	static title = "Create Webhook";
	static category = "Webhooks";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("Channel", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);
		this.addInput("Avatar URL", FlowIOTypes.String);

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

		this.addProperty("avatarUrl", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Avatar URL (optional)",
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
			return "// Connect a channel to Create Webhook.";
		}

		const channel = generator.valueToCode(this, 1);
		const name = inputOrText(generator, this, 2, "name");
		const avatar = inputOrTextOrNull(generator, this, 3, "avatarUrl");
		const reason = jsonOrNull(this.properties.reason);

		const options = [`name: ${name}`];

		if (avatar) options.push(`avatar: ${avatar}`);
		if (reason) options.push(`reason: ${reason}`);

		return `await ${channel}.createWebhook({\n${options
			.map((option) => `\t${option},`)
			.join("\n")}\n});`;
	}
}
