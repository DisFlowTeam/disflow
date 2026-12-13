import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientCreatedAt extends BaseNode {
	static title = "Client Created At";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Date", FlowIOTypes.Object);
	}

	nodeToCode(): string {
		return "(disflowClient.user?.createdAt ?? null)";
	}
}
