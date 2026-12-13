import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientPing extends BaseNode {
	static title = "Client Ping";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("Ping", FlowIOTypes.Number);
	}

	nodeToCode(): string {
		return "Math.round(disflowClient.ws.ping)";
	}
}
