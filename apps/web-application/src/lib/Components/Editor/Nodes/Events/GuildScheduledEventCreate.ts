import { DiscordEventRoot } from "./DiscordEventRoot";

export class OnGuildScheduledEventCreate extends DiscordEventRoot {
	static title = "On Scheduled Event Create";
	static eventName = "GuildScheduledEventCreate";
	static payload = "guildScheduledEvent";
	static requiredIntents = ["GuildScheduledEvents"];
}
