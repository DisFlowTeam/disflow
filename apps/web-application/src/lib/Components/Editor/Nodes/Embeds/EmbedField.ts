import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { embedBase, inputOrText } from "../helpers";

/**
 * Adds a name/value field to an embed.
 *
 * `inline` places the field next to other inline fields on wide screens.
 */
export class EmbedField extends BaseNode {
	static title = "Embed Field";
	static category = "Embeds";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Embeds);

		this.addInput("Embed", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);
		this.addInput("Value", FlowIOTypes.String);

		this.addProperty("name", "Field", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"Field",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addProperty("value", "Value", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Value",
			"Value",
			(value: string) => {
				this.properties.value = value;
			},
			{ property: "value" },
		);

		this.addProperty("inline", false, FlowIOTypes.Boolean);
		this.addWidget(
			"toggle",
			"Inline",
			false,
			(value: boolean) => {
				this.properties.inline = value;
			},
			{ property: "inline" },
		);

		this.addOutput("Embed", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		const embed = embedBase(generator, this);
		const name = inputOrText(generator, this, 1, "name");
		const value = inputOrText(generator, this, 2, "value");

		return `(${embed}.addFields({ name: ${name}, value: ${value}, inline: ${this.properties.inline === true} }))`;
	}
}
