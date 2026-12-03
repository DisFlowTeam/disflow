import * as ScheduledEventNodes from "../Components/Editor/Nodes/ScheduledEvents";
import { toObjectValues } from "./DefaultNodes";

/**
 * Nodes used by scheduled-event handlers: create, edit, delete, find and move
 * an event through its status lifecycle.
 */
export const SCHEDULED_EVENT_NODES = [
	...toObjectValues(ScheduledEventNodes),
] as const;
