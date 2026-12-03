import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/**
 * Converts any value with `String(...)`.
 *
 * Note that this renders `null` as `"null"` and `undefined` as `"undefined"`;
 * use the Fallback widget on Get Environment Variable when a default is
 * needed.
 */
export class ToText extends BaseNode {
	static title = "To Text";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);
		this.addInput("Value", FlowIOTypes.Any);
		this.addOutput("Text", FlowIOTypes.String);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) return '""';

		return `String(${generator.valueToCode(this, 0)})`;
	}
}
