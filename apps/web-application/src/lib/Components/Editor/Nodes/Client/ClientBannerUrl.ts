import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

export class ClientBannerUrl extends BaseNode {
	static title = "Client Banner URL";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);
		this.addOutput("URL", FlowIOTypes.String);
	}

	nodeToCode(): string {
		return `(disflowClient.user?.bannerURL({ size: 1024 }) ?? "")`;
	}
}
