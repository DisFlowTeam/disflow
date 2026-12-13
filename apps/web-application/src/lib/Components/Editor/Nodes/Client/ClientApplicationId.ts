import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientApplicationId extends BaseNode {
	static title = "Client Application ID";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("ID", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.application?.id ?? disflowClient.user?.id ?? "")`;
	}
}
