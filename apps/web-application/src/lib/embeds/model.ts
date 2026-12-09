import type { EmbedPreset, EmbedPresetInput } from "@disflow-team/local-data";
import { replacePlaceholders } from "./template";

export const EMBED_LIMITS = {
	name: 64,
	title: 256,
	description: 4096,
	fieldName: 256,
	fieldValue: 1024,
	fields: 25,
	footer: 2048,
	author: 256,
	total: 6000,
} as const;

export const DEFAULT_EMBED_COLOR = "#5865F2";

const PRESET_NAME_PATTERN = /^[\p{L}\p{N} _-]+$/u;
const PLACEHOLDER_PATTERN = /\{\{\{[^{}]*\}\}\}/g;

export interface EmbedValidationIssue {
	field: string;
	message: string;
}

export interface ResolvedEmbedField {
	name: string;
	value: string;
	inline: boolean;
}

export interface ResolvedEmbedPreview {
	color: string;
	author?: {
		name: string;
		iconUrl?: string;
		url?: string;
	};
	title: string;
	titleUrl: string;
	description: string;
	fields: ResolvedEmbedField[];
	thumbnail?: string;
	image?: string;
	footer?: {
		text: string;
		iconUrl?: string;
	};
	timestamp: boolean;
	isEmpty: boolean;
}

export function createEmptyEmbedPreset(name: string): EmbedPresetInput {
	return {
		name: name.trim(),
		color: DEFAULT_EMBED_COLOR,
		title: "",
		titleUrl: "",
		description: "",
		timestamp: false,
		thumbnail: "",
		image: "",
		fields: [],
	};
}

export function placeholderToken(name: string) {
	return ["{{{", name, "}}}"].join("");
}

export function cleanEmbedDraft(preset: EmbedPresetInput): EmbedPresetInput {
	const author = preset.author?.name.trim()
		? {
				name: preset.author.name,
				iconUrl: preset.author.iconUrl?.trim() || undefined,
				url: preset.author.url?.trim() || undefined,
			}
		: undefined;

	const footer =
		preset.footer &&
		(preset.footer.text.trim() || preset.footer.iconUrl?.trim())
			? {
					text: preset.footer.text,
					iconUrl: preset.footer.iconUrl?.trim() || undefined,
				}
			: undefined;

	return {
		...preset,
		name: preset.name.trim(),
		title: preset.title ?? "",
		titleUrl: preset.titleUrl?.trim() ?? "",
		description: preset.description ?? "",
		thumbnail: preset.thumbnail?.trim() ?? "",
		image: preset.image?.trim() ?? "",
		author,
		footer,
		fields: preset.fields
			.filter((field) => field.name.trim() || field.value.trim())
			.map((field) => ({
				name: field.name,
				value: field.value,
				inline: field.inline === true,
			})),
	};
}

export function embedDraftFrom(preset: EmbedPreset): EmbedPresetInput {
	const { id: _id, updatedAt: _updatedAt, ...input } = preset;

	return cleanEmbedDraft(input);
}

export function normalizeHexColor(value: string | undefined | null) {
	const text = String(value ?? "")
		.trim()
		.replace(/^#/, "");

	const expanded = /^[0-9a-f]{3}$/i.test(text)
		? text
				.split("")
				.map((char) => `${char}${char}`)
				.join("")
		: text;

	return /^[0-9a-f]{6}$/i.test(expanded) ? `#${expanded.toUpperCase()}` : null;
}

export function isHttpUrl(value: string, allowTemplates = false) {
	const trimmed = value.trim();

	if (!trimmed) return false;
	if (allowTemplates && /^\s*\{\{\{/.test(trimmed)) return true;

	const candidate = trimmed.replace(PLACEHOLDER_PATTERN, "sample");

	if (!candidate) return false;

	try {
		const url = new URL(candidate);

		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
}

export function presetNameError(
	name: string,
	existingNames: string[],
	currentName?: string,
) {
	const trimmed = name.trim();

	if (!trimmed) return "An embed name is required.";
	if (trimmed.length > EMBED_LIMITS.name)
		return `Embed names must be ${EMBED_LIMITS.name} characters or fewer.`;
	if (!PRESET_NAME_PATTERN.test(trimmed))
		return "Use letters, numbers, spaces, underscores and hyphens only.";

	const target = trimmed.toLocaleLowerCase();
	const current = currentName?.trim().toLocaleLowerCase();

	const taken = existingNames.some(
		(name) =>
			name.trim().toLocaleLowerCase() === target &&
			name.trim().toLocaleLowerCase() !== current,
	);

	return taken ? `An embed named "${trimmed}" already exists.` : null;
}

export function uniquePresetCopyName(name: string, existingNames: string[]) {
	const base = name.trim();
	const taken = new Set(
		existingNames.map((entry) => entry.trim().toLocaleLowerCase()),
	);

	for (let index = 1; ; index += 1) {
		const suffix = index === 1 ? " copy" : ` copy ${index}`;
		const prefix = base
			.slice(0, Math.max(1, EMBED_LIMITS.name - suffix.length))
			.trimEnd();

		const candidate = `${prefix}${suffix}`;

		if (!taken.has(candidate.toLocaleLowerCase())) return candidate;
	}
}

export function embedCharacterCount(preset: EmbedPresetInput) {
	let total =
		String(preset.title ?? "").length +
		String(preset.description ?? "").length +
		String(preset.author?.name ?? "").length +
		String(preset.footer?.text ?? "").length;

	for (const field of preset.fields) {
		total += field.name.length + field.value.length;
	}

	return total;
}

export function validateEmbedPreset(
	preset: EmbedPresetInput,
	existingNames: string[] = [],
	currentName?: string,
): EmbedValidationIssue[] {
	const issues: EmbedValidationIssue[] = [];
	const add = (field: string, message: string) =>
		issues.push({ field, message });

	const nameError = presetNameError(preset.name, existingNames, currentName);
	if (nameError) add("name", nameError);

	if (preset.color && !normalizeHexColor(preset.color))
		add("color", "Use a hex colour such as #5865F2.");

	if (String(preset.title ?? "").length > EMBED_LIMITS.title)
		add("title", `Titles must be ${EMBED_LIMITS.title} characters or fewer.`);

	if (String(preset.description ?? "").length > EMBED_LIMITS.description)
		add(
			"description",
			`Descriptions must be ${EMBED_LIMITS.description} characters or fewer.`,
		);

	if (preset.titleUrl?.trim() && !isHttpUrl(preset.titleUrl, true))
		add("titleUrl", "Enter a valid http(s) URL.");

	if (preset.author?.name && preset.author.name.length > EMBED_LIMITS.author)
		add(
			"author.name",
			`Author names must be ${EMBED_LIMITS.author} characters or fewer.`,
		);

	if (preset.author?.url?.trim() && !isHttpUrl(preset.author.url, true))
		add("author.url", "Enter a valid http(s) URL.");

	if (preset.author?.iconUrl?.trim() && !isHttpUrl(preset.author.iconUrl, true))
		add("author.iconUrl", "Enter a valid http(s) URL.");

	if (preset.footer?.text && preset.footer.text.length > EMBED_LIMITS.footer)
		add(
			"footer.text",
			`Footers must be ${EMBED_LIMITS.footer} characters or fewer.`,
		);

	if (preset.footer?.iconUrl?.trim() && !isHttpUrl(preset.footer.iconUrl, true))
		add("footer.iconUrl", "Enter a valid http(s) URL.");

	if (preset.thumbnail?.trim() && !isHttpUrl(preset.thumbnail, true))
		add("thumbnail", "Enter a valid http(s) URL.");

	if (preset.image?.trim() && !isHttpUrl(preset.image, true))
		add("image", "Enter a valid http(s) URL.");

	if (preset.fields.length > EMBED_LIMITS.fields)
		add("fields", `Embeds can have at most ${EMBED_LIMITS.fields} fields.`);

	preset.fields.forEach((field, index) => {
		if (!field.name.trim() && !field.value.trim()) return;

		if (!field.name.trim())
			add(`fields.${index}.name`, "A field name is required.");
		if (!field.value.trim())
			add(`fields.${index}.value`, "A field value is required.");

		if (field.name.length > EMBED_LIMITS.fieldName)
			add(
				`fields.${index}.name`,
				`Field names must be ${EMBED_LIMITS.fieldName} characters or fewer.`,
			);

		if (field.value.length > EMBED_LIMITS.fieldValue)
			add(
				`fields.${index}.value`,
				`Field values must be ${EMBED_LIMITS.fieldValue} characters or fewer.`,
			);
	});

	if (embedCharacterCount(preset) > EMBED_LIMITS.total)
		add(
			"total",
			`The total embed text must be ${EMBED_LIMITS.total} characters or fewer.`,
		);

	return issues;
}

export function resolveEmbedPreview(
	preset: EmbedPresetInput,
	samples: Record<string, string> = {},
): ResolvedEmbedPreview {
	const replace = (value?: string) =>
		replacePlaceholders(String(value ?? ""), samples);

	const fields = preset.fields
		.map((field) => ({
			name: replace(field.name),
			value: replace(field.value),
			inline: field.inline === true,
		}))
		.filter(
			(field) => field.name.trim().length > 0 || field.value.trim().length > 0,
		);

	const authorName = replace(preset.author?.name);
	const footerText = replace(preset.footer?.text);
	const title = replace(preset.title);
	const description = replace(preset.description);

	const author =
		authorName.trim().length > 0
			? {
					name: authorName,
					iconUrl: replace(preset.author?.iconUrl).trim() || undefined,
					url: replace(preset.author?.url).trim() || undefined,
				}
			: undefined;

	const footer =
		footerText.trim().length > 0 ||
		replace(preset.footer?.iconUrl).trim().length > 0
			? {
					text: footerText,
					iconUrl: replace(preset.footer?.iconUrl).trim() || undefined,
				}
			: undefined;

	const thumbnail = replace(preset.thumbnail).trim() || undefined;
	const image = replace(preset.image).trim() || undefined;

	return {
		color: normalizeHexColor(preset.color) ?? DEFAULT_EMBED_COLOR,
		author,
		title,
		titleUrl: replace(preset.titleUrl).trim(),
		description,
		fields,
		thumbnail,
		image,
		footer,
		timestamp: preset.timestamp === true,
		isEmpty:
			title.trim().length === 0 &&
			description.trim().length === 0 &&
			fields.length === 0 &&
			!author &&
			!footer &&
			!thumbnail &&
			!image,
	};
}
