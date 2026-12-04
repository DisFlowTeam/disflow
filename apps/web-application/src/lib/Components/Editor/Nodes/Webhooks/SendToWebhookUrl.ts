import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import {
	inputOrString,
	inputOrTextOrNull,
	messageFields,
	messageInputs,
} from "../helpers";

/**
 * Sends a message to any webhook URL with `WebhookClient`.
 *
 * Useful when the bot does not have Manage Webhooks in the target channel, or
 * when a URL is provided by an external service. Keep the URL in an environment
 * variable: it contains the webhook token.
 */
export class SendToWebhookUrl extends BaseNode {
	static title = "Send To Webhook URL";
	static category = "Webhooks";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Webhooks);

		this.addInput("URL", FlowIOTypes.String);
		this.addInput("Content", FlowIOTypes.Any);
		this.addInput("Username", FlowIOTypes.String);
		this.addInput("Avatar URL", FlowIOTypes.String);
		this.addInput("Row", FlowIOTypes.Object);
		this.addInput("Embed", FlowIOTypes.Object);

		this.addProperty("url", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"URL",
			"",
			(value: string) => {
				this.properties.url = value;
			},
			{ property: "url" },
		);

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
		const configured = String(this.properties.url ?? "").trim();

		if (this.inputs[1].link == null && configured.length === 0) {
			return "// Set a webhook URL for Send To Webhook URL.";
		}

		const url = inputOrString(generator, this, 1, "url");
		const payload = messageInputs(generator, this, 2, "content", 5, 6);
		const username = inputOrTextOrNull(generator, this, 3, "username");
		const avatarUrl = inputOrTextOrNull(generator, this, 4, "avatarUrl");

		const options = messageFields(payload, {
			forceContent: !payload.row && !payload.embed,
		});

		if (username) options.push(`username: ${username}`);
		if (avatarUrl) options.push(`avatarURL: ${avatarUrl}`);

		return `await (async () => {
	const disflowWebhook = new DisFlowDJS.WebhookClient({ url: ${url} });
	try {
		return await disflowWebhook.send({
${options.map((option) => `\t\t\t${option},`).join("\n")}
		});
	} finally {
		disflowWebhook.destroy();
	}
})();`;
	}
}
