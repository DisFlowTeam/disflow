import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientStatus extends BaseNode {
	static title = "Client Status";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Status", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.user?.presence?.status ?? "offline")`;
	}
}
