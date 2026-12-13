import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientReady extends BaseNode {
	static title = "Client Ready";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Ready", FlowIOTypes.Boolean);
	}

	nodeToCode(): string {
		return "disflowClient.isReady()";
	}
}
