import { DiscordEventRoot } from "./DiscordEventRoot";

export class OnGuildScheduledEventUpdate extends DiscordEventRoot {
	static title = "On Scheduled Event Update";
	static eventName = "GuildScheduledEventUpdate";
	static payload = "oldGuildScheduledEvent, newGuildScheduledEvent";
	static requiredIntents = ["GuildScheduledEvents"];
}
