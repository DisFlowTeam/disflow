import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { embedBase, jsonOrNull } from "../helpers";

/**
 * Sets the thumbnail and large image.
 *
 * Both URLs are widget-only; connect an Embed Text node first if the rest of
 * the embed is built dynamically.
 */
export class EmbedMedia extends BaseNode {
	static title = "Embed Media";
	static category = "Embeds";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Embeds);

		this.addInput("Embed", FlowIOTypes.Object);

		this.addProperty("thumbnail", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Thumbnail URL",
			"",
			(value: string) => {
				this.properties.thumbnail = value;
			},
			{ property: "thumbnail" },
		);

		this.addProperty("image", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Image URL",
			"",
			(value: string) => {
				this.properties.image = value;
			},
			{ property: "image" },
		);

		this.addOutput("Embed", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		const embed = embedBase(generator, this);
		const thumbnail = jsonOrNull(this.properties.thumbnail);
		const image = jsonOrNull(this.properties.image);

		const parts: string[] = [];

		if (thumbnail) parts.push(`.setThumbnail(${thumbnail})`);
		if (image) parts.push(`.setImage(${image})`);

		return parts.length > 0 ? `(${embed}${parts.join("")})` : embed;
	}
}
