import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientUsername extends BaseNode {
	static title = "Client Username";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Username", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.user?.username ?? "")`;
	}
}
