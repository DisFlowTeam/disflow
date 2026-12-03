import { DiscordEventRoot } from "./DiscordEventRoot";

export class OnGuildScheduledEventUserRemove extends DiscordEventRoot {
	static title = "On Scheduled Event User Remove";
	static eventName = "GuildScheduledEventUserRemove";
	static payload = "guildScheduledEvent, user";
	static requiredIntents = ["GuildScheduledEvents"];
}
