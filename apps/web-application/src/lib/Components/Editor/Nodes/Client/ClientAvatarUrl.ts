import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/** Valid Discord CDN sizes for an avatar. */
const SIZES = [64, 128, 256, 512, 1024, 2048, 4096];

export class ClientAvatarUrl extends BaseNode {
	static title = "Client Avatar URL";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);

		this.addProperty("size", "256", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Size",
			"256",
			(value: string) => {
				this.properties.size = value;
			},
			{ property: "size", values: SIZES.map(String) },
		);

		this.addOutput("URL", FlowIOTypes.String);
	}

	nodeToCode(): string {
		const size = Number(this.properties.size);
		const resolved = SIZES.includes(size) ? size : 256;

		return `(disflowClient.user?.displayAvatarURL({ size: ${resolved} }) ?? "")`;
	}
}
