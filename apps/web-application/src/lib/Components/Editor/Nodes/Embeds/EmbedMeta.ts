import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { embedBase, inputOrTextOrNull, jsonOrNull } from "../helpers";

/**
 * Sets the embed author, footer and timestamp.
 *
 * Author name, footer text and timestamp stay as inputs. Icon and author URLs
 * are widget-only, matching how often they are static.
 */
export class EmbedMeta extends BaseNode {
	static title = "Embed Meta";
	static category = "Embeds";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Embeds);

		this.addInput("Embed", FlowIOTypes.Object);
		this.addInput("Author Name", FlowIOTypes.String);
		this.addInput("Footer Text", FlowIOTypes.String);
		this.addInput("Time", FlowIOTypes.Any);

		this.addProperty("authorName", "Author name", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Author Name",
			"Author name",
			(value: string) => {
				this.properties.authorName = value;
			},
			{ property: "authorName" },
		);

		this.addProperty("authorIconUrl", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Author Icon URL",
			"",
			(value: string) => {
				this.properties.authorIconUrl = value;
			},
			{ property: "authorIconUrl" },
		);

		this.addProperty("authorUrl", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Author URL",
			"",
			(value: string) => {
				this.properties.authorUrl = value;
			},
			{ property: "authorUrl" },
		);

		this.addProperty("footerText", "Footer text", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Footer Text",
			"Footer text",
			(value: string) => {
				this.properties.footerText = value;
			},
			{ property: "footerText" },
		);

		this.addProperty("footerIconUrl", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Footer Icon URL",
			"",
			(value: string) => {
				this.properties.footerIconUrl = value;
			},
			{ property: "footerIconUrl" },
		);

		this.addProperty("includeTimestamp", true, FlowIOTypes.Boolean);
		this.addWidget(
			"toggle",
			"Include Timestamp",
			true,
			(value: boolean) => {
				this.properties.includeTimestamp = value;
			},
			{ property: "includeTimestamp" },
		);

		this.addProperty("time", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Time (blank = now)",
			"",
			(value: string) => {
				this.properties.time = value;
			},
			{ property: "time" },
		);

		this.addOutput("Embed", FlowIOTypes.Object);

		this.ensureWidth();
	}

	private ensureWidth(): void {
		if (this.size[0] < 320) this.setSize([320, this.size[1]]);
	}

	onConfigure(): void {
		this.ensureWidth();
	}

	nodeToCode(generator: BaseGenerator): string {
		const embed = embedBase(generator, this);
		const authorName = inputOrTextOrNull(generator, this, 1, "authorName");
		const footerText = inputOrTextOrNull(generator, this, 2, "footerText");
		const time = inputOrTextOrNull(generator, this, 3, "time");
		const authorIconUrl = jsonOrNull(this.properties.authorIconUrl);
		const authorUrl = jsonOrNull(this.properties.authorUrl);
		const footerIconUrl = jsonOrNull(this.properties.footerIconUrl);

		let code = embed;

		if (authorName) {
			const authorFields = [`name: ${authorName}`];
			if (authorIconUrl) authorFields.push(`iconURL: ${authorIconUrl}`);
			if (authorUrl) authorFields.push(`url: ${authorUrl}`);

			code += `.setAuthor({ ${authorFields.join(", ")} })`;
		}

		if (footerText) {
			const footerFields = [`text: ${footerText}`];
			if (footerIconUrl) footerFields.push(`iconURL: ${footerIconUrl}`);

			code += `.setFooter({ ${footerFields.join(", ")} })`;
		}

		if (this.properties.includeTimestamp !== false) {
			code += time ? `.setTimestamp(${time})` : ".setTimestamp()";
		}

		return code === embed ? embed : `(${code})`;
	}
}
