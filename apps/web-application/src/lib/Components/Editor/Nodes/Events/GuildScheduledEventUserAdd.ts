import { DiscordEventRoot } from "./DiscordEventRoot";

export class OnGuildScheduledEventUserAdd extends DiscordEventRoot {
	static title = "On Scheduled Event User Add";
	static eventName = "GuildScheduledEventUserAdd";
	static payload = "guildScheduledEvent, user";
	static requiredIntents = ["GuildScheduledEvents"];
}
