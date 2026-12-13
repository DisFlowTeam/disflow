import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientChannelCount extends BaseNode {
	static title = "Client Channel Count";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Count", FlowIOTypes.Number);
	}

	nodeToCode(): string {
		return "disflowClient.channels.cache.size";
	}
}
