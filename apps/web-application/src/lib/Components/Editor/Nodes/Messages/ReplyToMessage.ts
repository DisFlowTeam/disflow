import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { messageFields, messageInputs } from "../helpers";

export class ReplyToMessage extends BaseNode {
	static title = "Reply To Message";
	static category = "Messages";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Messages);

		this.addInput("Message", FlowIOTypes.Object);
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
	}

	nodeToCode(generator: BaseGenerator): string {
		const message = generator.valueToCode(this, 1);
		const payload = messageInputs(generator, this, 2, "content", 3, 4);

		if (!payload.row && !payload.embed) {
			return `await ${message}.reply(${payload.content});`;
		}

		const fields = messageFields(payload);

		return `await ${message}.reply({ ${fields.join(", ")} });`;
	}
}
