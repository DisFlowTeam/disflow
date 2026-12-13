import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientGuildCount extends BaseNode {
	static title = "Client Guild Count";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Count", FlowIOTypes.Number);
	}

	nodeToCode(): string {
		return "disflowClient.guilds.cache.size";
	}
}
