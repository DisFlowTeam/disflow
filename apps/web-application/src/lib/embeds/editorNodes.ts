import type { Application } from "@disflow-team/local-data";
import {
	createEmbedPresetNode,
	createMissingEmbedPresetNode,
} from "$lib/Components/Editor/Nodes/Embeds/presetNode";
import type { NodeClass } from "$lib/Components/Editor/Nodes/types";
import { referencedEmbedPresetIds } from "./graph";

export async function loadEmbedPresetNodes(
	app: Application,
	graph: unknown,
): Promise<NodeClass[]> {
	const presets = await app.bulkGetEmbeds();
	const nodes = presets.map(createEmbedPresetNode);
	const known = new Set(presets.map((preset) => preset.id));

	for (const id of referencedEmbedPresetIds(graph)) {
		if (known.has(id)) continue;

		nodes.push(createMissingEmbedPresetNode(id));
	}

	return nodes;
}
