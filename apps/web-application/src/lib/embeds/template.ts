import type { EmbedPresetInput } from "@disflow-team/local-data";

const PLACEHOLDER_PATTERN = /\{\{\{\s*([^{}]+?)\s*\}\}\}/g;

export function embedPlaceholderNames(preset: EmbedPresetInput): string[] {
	const names: string[] = [];
	const seen = new Set<string>();

	const collect = (value: string | undefined) => {
		if (!value) return;

		for (const match of value.matchAll(PLACEHOLDER_PATTERN)) {
			const name = match[1].trim();

			if (!name || seen.has(name)) continue;

			seen.add(name);
			names.push(name);
		}
	};

	collect(preset.color);
	collect(preset.title);
	collect(preset.titleUrl);
	collect(preset.description);
	collect(preset.author?.name);
	collect(preset.author?.iconUrl);
	collect(preset.author?.url);
	collect(preset.footer?.text);
	collect(preset.footer?.iconUrl);
	collect(preset.thumbnail);
	collect(preset.image);

	for (const field of preset.fields) {
		collect(field.name);
		collect(field.value);
	}

	return names;
}

export function replacePlaceholders(
	template: string,
	values: Record<string, string>,
): string {
	return template.replace(PLACEHOLDER_PATTERN, (match, name) => {
		const value = values[String(name).trim()];

		return value === undefined ? match : value;
	});
}

export function interpolateTemplate(
	template: string,
	resolve: (name: string) => string | null,
): string {
	const parts: string[] = [];
	let lastIndex = 0;

	for (const match of template.matchAll(PLACEHOLDER_PATTERN)) {
		const index = match.index ?? 0;
		const literal = template.slice(lastIndex, index);

		if (literal.length > 0) parts.push(JSON.stringify(literal));

		const name = match[1].trim();
		const expression = name.length > 0 ? resolve(name) : null;

		parts.push(
			expression === null ? JSON.stringify(match[0]) : `String(${expression})`,
		);
		lastIndex = index + match[0].length;
	}

	const tail = template.slice(lastIndex);
	if (tail.length > 0) parts.push(JSON.stringify(tail));

	if (parts.length === 0) return '""';

	return parts.length === 1 ? parts[0] : `(${parts.join(" + ")})`;
}
