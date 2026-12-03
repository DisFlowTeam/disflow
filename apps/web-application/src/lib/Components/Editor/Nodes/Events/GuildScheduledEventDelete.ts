import { DiscordEventRoot } from "./DiscordEventRoot";

export class OnGuildScheduledEventDelete extends DiscordEventRoot {
	static title = "On Scheduled Event Delete";
	static eventName = "GuildScheduledEventDelete";
	static payload = "guildScheduledEvent";
	static requiredIntents = ["GuildScheduledEvents"];
}
