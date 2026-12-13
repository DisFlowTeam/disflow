import { BaseNode, FlowIOTypes } from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

const UNITS = {
	Milliseconds: (value: string) => `Math.floor(${value})`,
	Seconds: (value: string) => `Math.floor(${value} / 1000)`,
	Minutes: (value: string) => `Math.floor(${value} / 60000)`,
} as const;

export class ClientUptime extends BaseNode {
	static title = "Client Uptime";
	static category = "Client";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Client);

		this.addProperty("unit", "Seconds", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Unit",
			"Seconds",
			(value: string) => {
				this.properties.unit = value;
			},
			{ property: "unit", values: Object.keys(UNITS) },
		);

		this.addOutput("Uptime", FlowIOTypes.Number);
	}

	nodeToCode(): string {
		const unit =
			UNITS[this.properties.unit as keyof typeof UNITS] ?? UNITS.Seconds;

		return unit("(disflowClient.uptime ?? 0)");
	}
}
