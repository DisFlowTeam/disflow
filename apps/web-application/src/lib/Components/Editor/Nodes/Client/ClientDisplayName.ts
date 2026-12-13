import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientDisplayName extends BaseNode {
	static title = "Client Display Name";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Name", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.user?.displayName ?? "")`;
	}
}
