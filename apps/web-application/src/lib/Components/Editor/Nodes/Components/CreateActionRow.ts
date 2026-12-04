import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

const ROW_TYPES = {
	Button: 5,
	Select: 1,
} as const;

/**
 * Groups components into a discord.js `ActionRowBuilder`.
 *
 * Button rows accept up to five buttons; select rows accept exactly one select
 * menu. Switching the type resizes the inputs, disconnecting components that no
 * longer fit.
 */
export class CreateActionRow extends BaseNode {
	static title = "Action Row";
	static category = "Components";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Components);

		this.addProperty("type", "Button", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Type",
			"Button",
			(value: string) => {
				this.properties.type = value;
				this.syncInputs();
			},
			{ property: "type", values: Object.keys(ROW_TYPES) },
		);

		this.syncInputs();
		this.addOutput("Row", FlowIOTypes.Object);
	}

	private syncInputs(): void {
		const count =
			ROW_TYPES[this.properties.type as keyof typeof ROW_TYPES] ??
			ROW_TYPES.Button;

		while (this.inputs.length > count) {
			this.removeInput(this.inputs.length - 1);
		}

		while (this.inputs.length < count) {
			this.addInput(`Component ${this.inputs.length + 1}`, FlowIOTypes.Any);
		}
	}

	nodeToCode(generator: BaseGenerator): string {
		const components: string[] = [];

		for (let i = 0; i < this.inputs.length; i++) {
			if (this.inputs[i].link == null) continue;

			components.push(generator.valueToCode(this, i));
		}

		const base = "new DisFlowDJS.ActionRowBuilder()";

		return components.length > 0
			? `${base}.addComponents(${components.join(", ")})`
			: base;
	}
}
