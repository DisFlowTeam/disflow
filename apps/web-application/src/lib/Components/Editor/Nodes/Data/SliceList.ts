import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrNumber } from "../helpers";

/**
 * Returns a slice of a list, without mutating the input.
 *
 * `end` is exclusive, matching `Array.prototype.slice`. When it is left at 0
 * and nothing is connected, the slice runs to the end of the list.
 */
export class SliceList extends BaseNode {
	static title = "Slice List";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);
		this.addInput("Start", FlowIOTypes.Number);
		this.addInput("End", FlowIOTypes.Number);

		this.addProperty("start", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"Start",
			0,
			(value: number) => {
				this.properties.start = value;
			},
			{ property: "start" },
		);

		this.addProperty("end", 0, FlowIOTypes.Number);
		this.addWidget(
			"number",
			"End (0 = rest)",
			0,
			(value: number) => {
				this.properties.end = value;
			},
			{ property: "end" },
		);

		this.addOutput("List", FlowIOTypes.Array);
	}

	nodeToCode(generator: BaseGenerator): string {
		const list =
			this.inputs[0].link == null ? "[]" : generator.valueToCode(this, 0);
		const start = inputOrNumber(generator, this, 1, "start");
		const hasEnd =
			this.inputs[2].link != null || Number(this.properties.end) > 0;

		if (!hasEnd) {
			return `((disflowList, disflowStart) => (disflowList ?? []).slice(disflowStart))((${list}), (${start}))`;
		}

		const end = inputOrNumber(generator, this, 2, "end");

		return `((disflowList, disflowStart, disflowEnd) => (disflowList ?? []).slice(disflowStart, disflowEnd))((${list}), (${start}), (${end}))`;
	}
}
