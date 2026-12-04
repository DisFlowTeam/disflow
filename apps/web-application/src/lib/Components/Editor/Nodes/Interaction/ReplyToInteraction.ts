import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { messageFields, messageInputs } from "../helpers";

export class ReplyToInteraction extends BaseNode {
	static title = "Reply To Interaction";
	static category = "Interaction";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Interaction);

		this.addInput("Interaction", FlowIOTypes.Object);
		this.addInput("Content", FlowIOTypes.Any);
		this.addInput("Row", FlowIOTypes.Object);
		this.addInput("Embed", FlowIOTypes.Object);
		this.addProperty("content", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Content",
			"",
			(value: string) => {
				this.properties.content = value;
			},
			{
				property: "content",
			},
		);

		this.addProperty("ephemeral", false, FlowIOTypes.Boolean);
		this.addWidget(
			"toggle",
			"Ephemeral",
			false,
			(value: boolean) => {
				this.properties.ephemeral = value;
			},
			{
				property: "ephemeral",
			},
		);
	}

	nodeToCode(generator: BaseGenerator): string {
		const interaction = generator.valueToCode(this, 1);
		const payload = messageInputs(generator, this, 2, "content", 3, 4);
		const hasExtras = Boolean(payload.row || payload.embed);

		if (this.properties.ephemeral) {
			const fields = messageFields(payload, { forceContent: !hasExtras });
			fields.push("flags: DisFlowDJS.MessageFlags.Ephemeral");

			return `await ${interaction}.reply({ ${fields.join(", ")} });`;
		}

		if (!hasExtras) return `await ${interaction}.reply(${payload.content});`;

		const fields = messageFields(payload);

		return `await ${interaction}.reply({ ${fields.join(", ")} });`;
	}
}
