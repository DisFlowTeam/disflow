import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/**
 * Returns the first index of a value, or -1 when it is not present.
 *
 * Uses strict equality (`Array.prototype.indexOf`), so objects only match the
 * same instance.
 */
export class IndexOf extends BaseNode {
	static title = "Index Of";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);
		this.addInput("Value", FlowIOTypes.Any);

		this.addOutput("Index", FlowIOTypes.Number);
	}

	nodeToCode(generator: BaseGenerator): string {
		const list =
			this.inputs[0].link == null ? "[]" : generator.valueToCode(this, 0);
		const value =
			this.inputs[1].link == null
				? "undefined"
				: generator.valueToCode(this, 1);

		return `(${list} ?? []).indexOf(${value})`;
	}
}
