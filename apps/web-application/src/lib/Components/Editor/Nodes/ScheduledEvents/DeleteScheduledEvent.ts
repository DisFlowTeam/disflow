import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

/** Deletes a guild scheduled event. */
export class DeleteScheduledEvent extends BaseNode {
	static title = "Delete Scheduled Event";
	static category = "Scheduled Events";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.ScheduledEvents);
		this.addInput("Event", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[1].link == null) {
			return "// Connect an event to Delete Scheduled Event.";
		}

		return `await ${generator.valueToCode(this, 1)}.delete();`;
	}
}
