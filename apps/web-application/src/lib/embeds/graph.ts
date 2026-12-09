export const EMBED_PRESET_CATEGORY = "Embed Presets";

export const EMBED_PRESET_PREFIX = `${EMBED_PRESET_CATEGORY}/`;

export function embedPresetReferenceName(id: string) {
	return `${EMBED_PRESET_PREFIX}${id}`;
}

export function referencedEmbedPresetIds(graph: unknown): string[] {
	const nodes = (graph as { nodes?: Array<{ type?: unknown }> } | undefined)
		?.nodes;

	if (!Array.isArray(nodes)) return [];

	const ids = new Set<string>();

	for (const node of nodes) {
		const type = typeof node?.type === "string" ? node.type : "";

		if (!type.startsWith(EMBED_PRESET_PREFIX)) continue;

		const id = type.slice(EMBED_PRESET_PREFIX.length);
		if (id.length > 0) ids.add(id);
	}

	return [...ids];
}
