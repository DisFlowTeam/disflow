import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { addSelectMenuOptions, selectMenuCode } from "./selectMenu";

/**
 * Builds a discord.js `ChannelSelectMenuBuilder`.
 *
 * `Channel Types` is a comma-separated list of `ChannelType` names, for
 * example `GuildText, GuildVoice`. Leave it empty to allow every channel type.
 */
export class ChannelSelectMenu extends BaseNode {
	static title = "Channel Select Menu";
	static category = "Components";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Components);
		this.addInput("Custom ID", FlowIOTypes.String);
		addSelectMenuOptions(this);

		this.addProperty("channelTypes", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Channel Types",
			"",
			(value: string) => {
				this.properties.channelTypes = value;
			},
			{ property: "channelTypes" },
		);

		this.addOutput("Menu", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		let code = selectMenuCode("ChannelSelectMenuBuilder", generator, this);

		const channelTypes = String(this.properties.channelTypes ?? "")
			.split(",")
			.map((type) => type.trim())
			.filter(Boolean);

		if (channelTypes.length > 0) {
			code += `.setChannelTypes(${channelTypes
				.map((type) => `DisFlowDJS.ChannelType.${type}`)
				.join(", ")})`;
		}

		return code;
	}
}
