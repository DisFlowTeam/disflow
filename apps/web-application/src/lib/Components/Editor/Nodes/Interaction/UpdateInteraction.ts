import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { messageFields, messageInputs } from "../helpers";

export class UpdateInteraction extends BaseNode {
	static title = "Update Interaction";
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
	}

	nodeToCode(generator: BaseGenerator): string {
		const interaction = generator.valueToCode(this, 1);
		const payload = messageInputs(generator, this, 2, "content", 3, 4);

		if (!payload.row && !payload.embed) {
			return `await ${interaction}.update(${payload.content});`;
		}

		const fields = messageFields(payload);

		return `await ${interaction}.update({ ${fields.join(", ")} });`;
	}
}
