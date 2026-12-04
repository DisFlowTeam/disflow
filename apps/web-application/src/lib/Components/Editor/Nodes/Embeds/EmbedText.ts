import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { embedBase, inputOrTextOrNull, jsonOrNull } from "../helpers";

/**
 * Sets the main embed text: title, description, title URL and colour.
 *
 * Title and description stay as inputs because they are usually dynamic. The
 * URL is widget-only; use a Text node into the title if it needs to be built
 * at runtime.
 */
export class EmbedText extends BaseNode {
	static title = "Embed Text";
	static category = "Embeds";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Embeds);

		this.addInput("Embed", FlowIOTypes.Object);
		this.addInput("Title", FlowIOTypes.String);
		this.addInput("Description", FlowIOTypes.String);
		this.addInput("Color", FlowIOTypes.Any);

		this.addProperty("title", "Embed title", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Title",
			"Embed title",
			(value: string) => {
				this.properties.title = value;
			},
			{ property: "title" },
		);

		this.addProperty("description", "Embed description", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Description",
			"Embed description",
			(value: string) => {
				this.properties.description = value;
			},
			{ property: "description" },
		);

		this.addProperty("url", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Title URL",
			"",
			(value: string) => {
				this.properties.url = value;
			},
			{ property: "url" },
		);

		this.addProperty("color", "#5865F2", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Color",
			"#5865F2",
			(value: string) => {
				this.properties.color = value;
			},
			{ property: "color" },
		);

		this.addOutput("Embed", FlowIOTypes.Object);

		this.ensureWidth();
	}

	private ensureWidth(): void {
		if (this.size[0] < 280) this.setSize([280, this.size[1]]);
	}

	onConfigure(): void {
		this.ensureWidth();
	}

	nodeToCode(generator: BaseGenerator): string {
		const embed = embedBase(generator, this);
		const title = inputOrTextOrNull(generator, this, 1, "title");
		const description = inputOrTextOrNull(generator, this, 2, "description");
		const color = inputOrTextOrNull(generator, this, 3, "color");
		const url = jsonOrNull(this.properties.url);

		let code = embed;

		if (title) code += `.setTitle(${title})`;
		if (description) code += `.setDescription(${description})`;
		if (color) code += `.setColor(${color})`;
		if (url) code += `.setURL(${url})`;

		return code === embed ? embed : `(${code})`;
	}
}
