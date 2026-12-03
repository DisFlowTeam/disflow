import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/**
 * Checks whether a list contains a value.
 *
 * Uses `Array.prototype.includes`, so `NaN` matches `NaN` and objects only
 * match the same instance.
 */
export class ListContains extends BaseNode {
	static title = "List Contains";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);
		this.addInput("Value", FlowIOTypes.Any);

		this.addOutput("Contains", FlowIOTypes.Boolean);
	}

	nodeToCode(generator: BaseGenerator): string {
		const list =
			this.inputs[0].link == null ? "[]" : generator.valueToCode(this, 0);
		const value =
			this.inputs[1].link == null
				? "undefined"
				: generator.valueToCode(this, 1);

		return `(${list} ?? []).includes(${value})`;
	}
}
