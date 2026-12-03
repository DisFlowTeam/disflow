import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { jsonOrNull } from "../helpers";

const STATUSES = {
	"Active (start)": "Active",
	"Completed (finish)": "Completed",
	"Canceled (cancel)": "Canceled",
} as const;

/**
 * Moves a scheduled event through its lifecycle.
 *
 * Discord only allows Scheduled -> Active/Canceled and Active -> Completed,
 * exactly like the event's own `setStatus` method.
 */
export class SetScheduledEventStatus extends BaseNode {
	static title = "Set Scheduled Event Status";
	static category = "Scheduled Events";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.ScheduledEvents);

		this.addInput("Event", FlowIOTypes.Object);

		this.addProperty("status", "Active (start)", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Status",
			"Active (start)",
			(value: string) => {
				this.properties.status = value;
			},
			{ property: "status", values: Object.keys(STATUSES) },
		);

		this.addProperty("reason", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Reason (optional)",
			"",
			(value: string) => {
				this.properties.reason = value;
			},
			{ property: "reason" },
		);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[1].link == null) {
			return "// Connect an event to Set Scheduled Event Status.";
		}

		const event = generator.valueToCode(this, 1);
		const status =
			STATUSES[this.properties.status as keyof typeof STATUSES] ??
			STATUSES["Active (start)"];
		const reason = jsonOrNull(this.properties.reason);

		return `await ${event}.setStatus(DisFlowDJS.GuildScheduledEventStatus.${status}${reason ? `, ${reason}` : ""});`;
	}
}
