import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

const SORTS = {
	"Text (A to Z)": "(a, b) => String(a).localeCompare(String(b))",
	"Text (Z to A)": "(a, b) => String(b).localeCompare(String(a))",
	"Number (ascending)": "(a, b) => Number(a) - Number(b)",
	"Number (descending)": "(a, b) => Number(b) - Number(a)",
} as const;

/** Returns a sorted copy of a list. The input list is not mutated. */
export class SortList extends BaseNode {
	static title = "Sort List";
	static category = "Data";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Data);

		this.addInput("List", FlowIOTypes.Array);

		this.addProperty("mode", "Text (A to Z)", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Sort by",
			"Text (A to Z)",
			(value: string) => {
				this.properties.mode = value;
			},
			{ property: "mode", values: Object.keys(SORTS) },
		);

		this.addOutput("List", FlowIOTypes.Array);
	}

	nodeToCode(generator: BaseGenerator): string {
		const list =
			this.inputs[0].link == null ? "[]" : generator.valueToCode(this, 0);
		const comparator =
			SORTS[this.properties.mode as keyof typeof SORTS] ??
			SORTS["Text (A to Z)"];

		return `[...(${list} ?? [])].sort(${comparator})`;
	}
}
