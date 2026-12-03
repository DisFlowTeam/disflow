import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber } from "../helpers";

/**
 * Returns a copy of the list with one item replaced.
 *
 * Assigning past the end of the list grows it, exactly like normal JavaScript
 * array assignment.
 */
export class SetListItem extends BaseNode {
	static title = "Set List Item";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);
		this.addInput("Index", FlowIOTypes.Number);
		this.addInput("Value", FlowIOTypes.Any);

		this.addProperty("index", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Index",
			0,
			(value: number) => {
				this.properties.index = value;
			},
			{ property: "index" },
		);

		this.addOutput("List", FlowIOTypes.Array);
	}

	nodeToCode(generator: BaseGenerator): string {
		const list =
			this.inputs[0].link == null ? "[]" : generator.valueToCode(this, 0);
		const index = inputOrNumber(generator, this, 1, "index");
		const value =
			this.inputs[2].link == null
				? "undefined"
				: generator.valueToCode(this, 2);

		return `((disflowList, disflowIndex, disflowValue) => {
	const disflowCopy = [...(disflowList ?? [])];
	disflowCopy[disflowIndex] = disflowValue;
	return disflowCopy;
})((${list}), (${index}), (${value}))`;
	}
}
