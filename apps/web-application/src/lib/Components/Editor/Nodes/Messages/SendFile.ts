import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { jsonOrNull, messageFields, messageInputs } from "../helpers";

/**
 * Sends a local file or URL as an attachment.
 *
 * Relative paths resolve from the generated bot's working directory.
 */
export class SendFile extends BaseNode {
	static title = "Send File";
	static category = "Messages";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Messages);

		this.addInput("Channel", FlowIOTypes.Object);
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
			{ property: "content" },
		);

		this.addProperty("file", "./file.png", FlowIOTypes.String);
		this.addWidget(
			"text",
			"File",
			"./file.png",
			(value: string) => {
				this.properties.file = value;
			},
			{ property: "file" },
		);
	}

	nodeToCode(generator: BaseGenerator): string {
		const channel = generator.valueToCode(this, 1);
		const payload = messageInputs(generator, this, 2, "content", 3, 4);
		const file = jsonOrNull(this.properties.file) ?? '"./file.png"';
		const fields = messageFields(payload);

		fields.push(`files: [${file}]`);

		return `await ${channel}.send({ ${fields.join(", ")} });`;
	}
}
