import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/**
 * Converts any value with `Number(...)`.
 *
 * Text that is not numeric becomes `NaN`; use a Comparison node if the result
 * needs validating.
 */
export class ToNumber extends BaseNode {
	static title = "To Number";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);
		this.addInput("Value", FlowIOTypes.Any);
		this.addOutput("Number", FlowIOTypes.Number);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) return "0";

		return `Number(${generator.valueToCode(this, 0)})`;
	}
}
