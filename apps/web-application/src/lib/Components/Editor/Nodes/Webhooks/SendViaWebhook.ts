import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrTextOrNull, messageFields, messageInputs } from "../helpers";

/**
 * Sends a message through an existing webhook object.
 *
 * `username` and `avatarURL` overrides only work for webhooks owned by this
 * application; Discord rejects them for webhooks created by other users.
 */
export class SendViaWebhook extends BaseNode {
	static title = "Send Via Webhook";
	static category = "Webhooks";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("Webhook", FlowIOTypes.Object);
		this.addInput("Content", FlowIOTypes.Any);
		this.addInput("Username", FlowIOTypes.String);
		this.addInput("Avatar URL", FlowIOTypes.String);
		this.addInput("Row", FlowIOTypes.Object);
		this.addInput("Embed", FlowIOTypes.Object);

		this.addProperty("content", "Hello from DisFlow!", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Content",
			"Hello from DisFlow!",
			(value: string) => {
				this.properties.content = value;
			},
			{ property: "content" },
		);

		this.addProperty("username", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Username (optional)",
			"",
			(value: string) => {
				this.properties.username = value;
			},
			{ property: "username" },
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
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[1].link == null) {
			return "// Connect a webhook to Send Via Webhook.";
		}

		const webhook = generator.valueToCode(this, 1);
		const payload = messageInputs(generator, this, 2, "content", 5, 6);
		const username = inputOrTextOrNull(generator, this, 3, "username");
		const avatarUrl = inputOrTextOrNull(generator, this, 4, "avatarUrl");

		const options = messageFields(payload, {
			forceContent: !payload.row && !payload.embed,
		});

		if (username) options.push(`username: ${username}`);
		if (avatarUrl) options.push(`avatarURL: ${avatarUrl}`);

		return `await ${webhook}.send({\n${options
			.map((option) => `\t${option},`)
			.join("\n")}\n});`;
	}
}
