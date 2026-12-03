import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrString } from "../helpers";

/**
 * Looks a guild scheduled event up by name.
 *
 * `scheduledEvents.fetch()` refreshes the manager cache, so this works even
 * before the guild's events have been received.
 */
export class FindScheduledEvent extends BaseNode {
	static title = "Find Scheduled Event";
	static category = "Scheduled Events";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.ScheduledEvents);

		this.addInput("Guild", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);

		this.addProperty("name", "Event name", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"Event name",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addOutput("Event", FlowIOTypes.Object);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) {
			return "// Connect a guild to Find Scheduled Event.";
		}

		const guild = generator.valueToCode(this, 0);
		const name = inputOrString(generator, this, 1, "name");

		return `(await ${guild}.scheduledEvents.fetch()).find((event) => event.name === ${name})`;
	}
}
