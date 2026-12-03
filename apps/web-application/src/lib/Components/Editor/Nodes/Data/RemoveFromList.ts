import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber } from "../helpers";

/**
 * Returns a copy of the list with one item removed.
 *
 * Like the other list nodes, the input is never mutated so chained nodes stay
 * predictable. Out-of-range indexes are ignored by `splice`.
 */
export class RemoveFromList extends BaseNode {
	static title = "Remove From List";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);
		this.addInput("Index", FlowIOTypes.Number);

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

		return `((disflowList, disflowIndex) => {
	const disflowCopy = [...(disflowList ?? [])];
	disflowCopy.splice(disflowIndex, 1);
	return disflowCopy;
})((${list}), (${index}))`;
	}
}
