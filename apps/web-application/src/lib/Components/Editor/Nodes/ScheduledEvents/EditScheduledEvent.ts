import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrTextOrNull, jsonOrNull } from "../helpers";

/**
 * Edits a guild scheduled event.
 *
 * Only the fields that are connected or filled in are sent, so leaving a
 * widget empty keeps the existing value. discord.js accepts
 * `entityMetadata.location` for external events.
 */
export class EditScheduledEvent extends BaseNode {
	static title = "Edit Scheduled Event";
	static category = "Scheduled Events";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.ScheduledEvents);

		this.addInput("Event", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);
		this.addInput("Start Time", FlowIOTypes.Any);
		this.addInput("End Time", FlowIOTypes.Any);
		this.addInput("Description", FlowIOTypes.String);
		this.addInput("Location", FlowIOTypes.String);

		this.addProperty("name", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Name",
			"",
			(value: string) => {
				this.properties.name = value;
			},
			{ property: "name" },
		);

		this.addProperty("startTime", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Start Time (ISO)",
			"",
			(value: string) => {
				this.properties.startTime = value;
			},
			{ property: "startTime" },
		);

		this.addProperty("endTime", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"End Time (ISO)",
			"",
			(value: string) => {
				this.properties.endTime = value;
			},
			{ property: "endTime" },
		);

		this.addProperty("description", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Description",
			"",
			(value: string) => {
				this.properties.description = value;
			},
			{ property: "description" },
		);

		this.addProperty("location", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Location (external)",
			"",
			(value: string) => {
				this.properties.location = value;
			},
			{ property: "location" },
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
		if (this.inputs[0].link == null) {
			return "// Connect an event to Edit Scheduled Event.";
		}

		const name = inputOrTextOrNull(generator, this, 1, "name");
		const start = inputOrTextOrNull(generator, this, 2, "startTime");
		const end = inputOrTextOrNull(generator, this, 3, "endTime");
		const description = inputOrTextOrNull(generator, this, 4, "description");
		const location = inputOrTextOrNull(generator, this, 5, "location");
		const reason = jsonOrNull(this.properties.reason);

		const fields: string[] = [];

		if (name) fields.push(`name: ${name}`);
		if (start) fields.push(`scheduledStartTime: ${start}`);
		if (end) fields.push(`scheduledEndTime: ${end}`);
		if (description) fields.push(`description: ${description}`);
		if (location) fields.push(`entityMetadata: { location: ${location} }`);
		if (reason) fields.push(`reason: ${reason}`);

		if (fields.length === 0) {
			return "// Set at least one field for Edit Scheduled Event.";
		}

		const event = generator.valueToCode(this, 0);

		return `await ${event}.edit({\n${fields
			.map((field) => `\t${field},`)
			.join("\n")}\n});`;
	}
}
