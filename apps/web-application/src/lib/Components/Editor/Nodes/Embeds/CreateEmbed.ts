import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/**
 * Starts an empty discord.js `EmbedBuilder`.
 *
 * Use the `Embed Text`, `Embed Meta`, `Embed Media` and `Embed Field` nodes to
 * fill it in, then connect it to `Send Message` or `Reply To Message`. Every
 * embed node can also start its own builder, so this node is optional.
 */
export class CreateEmbed extends BaseNode {
	static title = "Create Embed";
	static category = "Embeds";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Embeds);
		this.addOutput("Embed", FlowIOTypes.Object);
	}

	nodeToCode(): string {
		return "new DisFlowDJS.EmbedBuilder()";
	}
}
