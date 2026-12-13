import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientId extends BaseNode {
	static title = "Client ID";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("ID", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.user?.id ?? "")`;
	}
}
