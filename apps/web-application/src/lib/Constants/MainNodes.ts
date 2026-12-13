import * as ClientNodes from "../Components/Editor/Nodes/Client";
import * as ConsoleNodes from "../Components/Editor/Nodes/Console";
import * as ControlNodes from "../Components/Editor/Nodes/Control";
import * as DataNodes from "../Components/Editor/Nodes/Data";
import * as DatabaseNodes from "../Components/Editor/Nodes/Database";
import * as DiscordNodes from "../Components/Editor/Nodes/Discord";
import * as EmbedNodes from "../Components/Editor/Nodes/Embeds";
import * as MathsNodes from "../Components/Editor/Nodes/Math";
import * as ScheduledEventNodes from "../Components/Editor/Nodes/ScheduledEvents";
import * as StringNodes from "../Components/Editor/Nodes/Strings";
import * as VariableNodes from "../Components/Editor/Nodes/Variables";
import * as WebhookNodes from "../Components/Editor/Nodes/Webhooks";
import { toObjectValues } from "./DefaultNodes";

/**
 * Nodes that make sense in the bot's main file.
 * These are 'safe' nodes which doesn't need any event-based values
 * so the user can't accidently 'screw up' an undefined value
 */
export const MAIN_NODES = [
	...toObjectValues(ClientNodes),
	...toObjectValues(ConsoleNodes),
	...toObjectValues(ControlNodes),
	...toObjectValues(DataNodes),
	...toObjectValues(DatabaseNodes),
	...toObjectValues(DiscordNodes),
	...toObjectValues(EmbedNodes),
	...toObjectValues(MathsNodes),
	...toObjectValues(ScheduledEventNodes),
	...toObjectValues(StringNodes),
	...toObjectValues(VariableNodes),
	...toObjectValues(WebhookNodes),
] as const;
