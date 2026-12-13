const PLACEHOLDER_PATTERN = /\{\{\{\s*([^{}]+?)\s*\}\}\}/g;

export function placeholderNames(
	...values: Array<string | undefined | null>
): string[] {
	const names: string[] = [];
	const seen = new Set<string>();

	for (const value of values) {
		if (!value) continue;

		for (const match of value.matchAll(PLACEHOLDER_PATTERN)) {
			const name = match[1].trim();

			if (!name || seen.has(name)) continue;

			seen.add(name);
			names.push(name);
		}
	}

	return names;
}

export function placeholderToken(name: string) {
	return ["{{{", name, "}}}"].join("");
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
