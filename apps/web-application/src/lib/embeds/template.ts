import type { EmbedPresetInput } from "@disflow-team/local-data";
import { placeholderNames } from "$lib/placeholders";

export {
	interpolateTemplate,
	replacePlaceholders,
} from "$lib/placeholders";

export function embedPlaceholderNames(preset: EmbedPresetInput): string[] {
	const values: Array<string | undefined> = [
		preset.color,
		preset.title,
		preset.titleUrl,
		preset.description,
		preset.author?.name,
		preset.author?.iconUrl,
		preset.author?.url,
		preset.footer?.text,
		preset.footer?.iconUrl,
		preset.thumbnail,
		preset.image,
	];

	for (const field of preset.fields) {
		values.push(field.name, field.value);
	}

	return placeholderNames(...values);
}
