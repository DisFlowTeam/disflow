import type { Application } from "@disflow-team/local-data";
import { referencedEmbedPresetIds } from "./graph";

export interface EmbedUsage {
	main: boolean;
	events: string[];
	commands: string[];
}

export type EmbedUsageMap = Map<string, EmbedUsage>;

function entry(usage: EmbedUsageMap, id: string) {
	let value = usage.get(id);

	if (!value) {
		value = { main: false, events: [], commands: [] };
		usage.set(id, value);
	}

	return value;
}

export async function collectEmbedUsage(
	app: Application,
): Promise<EmbedUsageMap> {
	const usage: EmbedUsageMap = new Map();

	for (const id of referencedEmbedPresetIds(await app.getMainGraph())) {
		entry(usage, id).main = true;
	}

	const eventNames = [...app.schema.eventData.keys()];
	const eventGraphs = await Promise.all(
		eventNames.map((name) => app.getEventGraph(name)),
	);

	eventNames.forEach((name, index) => {
		for (const id of referencedEmbedPresetIds(eventGraphs[index])) {
			entry(usage, id).events.push(name);
		}
	});

	const commands = await app.bulkGetCommands();
	const commandGraphs = await Promise.all(
		commands.map((command) => app.getCommandGraph(command.name)),
	);

	commands.forEach((command, index) => {
		for (const id of referencedEmbedPresetIds(commandGraphs[index])) {
			entry(usage, id).commands.push(command.name);
		}
	});

	return usage;
}

export function embedUsageCount(usage: EmbedUsage | undefined) {
	if (!usage) return 0;

	return (usage.main ? 1 : 0) + usage.events.length + usage.commands.length;
}
