import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";
import { inputOrText, inputOrTextOrNull, jsonOrNull } from "../helpers";

const ENTITY_TYPES = {
	External: "External",
	"Voice channel": "Voice",
	"Stage channel": "StageInstance",
} as const;

/**
 * Creates a guild scheduled event.
 *
 * External events use `entityMetadata.location`; voice and stage events use
 * `channel`. `scheduledStartTime` accepts anything discord.js treats as a
 * `DateResolvable` (ISO string, timestamp or Date).
 */
export class CreateScheduledEvent extends BaseNode {
	static title = "Create Scheduled Event";
	static category = "Scheduled Events";

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.ScheduledEvents);

		this.addInput("Guild", FlowIOTypes.Object);
		this.addInput("Name", FlowIOTypes.String);
		this.addInput("Start Time", FlowIOTypes.Any);
		this.addInput("End Time", FlowIOTypes.Any);
		this.addInput("Channel", FlowIOTypes.Object);
		this.addInput("Description", FlowIOTypes.String);
		this.addInput("Location", FlowIOTypes.String);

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

		this.addProperty("type", "External", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Type",
			"External",
			(value: string) => {
				this.properties.type = value;
			},
			{ property: "type", values: Object.keys(ENTITY_TYPES) },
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
			"End Time (ISO, optional)",
			"",
			(value: string) => {
				this.properties.endTime = value;
			},
			{ property: "endTime" },
		);

		this.addProperty("description", "", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Description (optional)",
			"",
			(value: string) => {
				this.properties.description = value;
			},
			{ property: "description" },
		);

		this.addProperty("location", "Online", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Location (external)",
			"Online",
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
		if (this.inputs[1].link == null) {
			return "// Connect a guild to Create Scheduled Event.";
		}

		const type =
			ENTITY_TYPES[this.properties.type as keyof typeof ENTITY_TYPES] ??
			ENTITY_TYPES.External;
		const start = inputOrTextOrNull(generator, this, 3, "startTime");

		if (!start) {
			return "// Set a start time for Create Scheduled Event.";
		}

		const guild = generator.valueToCode(this, 1);
		const name = inputOrText(generator, this, 2, "name");
		const end = inputOrTextOrNull(generator, this, 4, "endTime");
		const description = inputOrTextOrNull(generator, this, 6, "description");
		const location = inputOrTextOrNull(generator, this, 7, "location");
		const reason = jsonOrNull(this.properties.reason);

		const options = [
			`name: ${name}`,
			`scheduledStartTime: ${start}`,
			"privacyLevel: DisFlowDJS.GuildScheduledEventPrivacyLevel.GuildOnly",
			`entityType: DisFlowDJS.GuildScheduledEventEntityType.${type}`,
		];

		if (end) options.push(`scheduledEndTime: ${end}`);
		if (description) options.push(`description: ${description}`);
		if (reason) options.push(`reason: ${reason}`);

		if (type === ENTITY_TYPES.External) {
			options.push(
				`entityMetadata: { location: ${location ?? JSON.stringify("Online")} }`,
			);
		} else {
			if (this.inputs[5].link == null) {
				return "// Connect a voice or stage channel to Create Scheduled Event.";
			}

			options.push(`channel: ${generator.valueToCode(this, 5)}`);
		}

		return `await ${guild}.scheduledEvents.create({\n${options
			.map((option) => `\t${option},`)
			.join("\n")}\n});`;
	}
}
