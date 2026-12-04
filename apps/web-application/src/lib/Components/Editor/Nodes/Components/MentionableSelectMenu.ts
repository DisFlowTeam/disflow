import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { addSelectMenuOptions, selectMenuCode } from "./selectMenu";

/** Builds a discord.js `MentionableSelectMenuBuilder`. */
export class MentionableSelectMenu extends BaseNode {
	static title = "Mentionable Select Menu";
	static category = "Components";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Components);
		this.addInput("Custom ID", FlowIOTypes.String);
		addSelectMenuOptions(this);
		this.addOutput("Menu", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		return selectMenuCode("MentionableSelectMenuBuilder", generator, this);
	}
}
