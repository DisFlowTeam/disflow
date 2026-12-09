import type { BaseGenerator, BaseNode } from "@disflow-team/code-gen";
import type { EmbedPreset } from "@disflow-team/local-data";
import { interpolateTemplate } from "./template";

function inputExpression(
	generator: BaseGenerator,
	node: BaseNode,
	name: string,
): string | null {
	const index = node.inputs.findIndex((input) => input.name === name);

	if (index < 0) return null;

	const input = node.inputs[index];
	if (input.link === null || input.link === undefined) return null;

	return generator.valueToCode(node, index);
}

export function embedPresetToCode(
	generator: BaseGenerator,
	node: BaseNode,
	preset: EmbedPreset,
): string {
	const resolve = (name: string) => inputExpression(generator, node, name);

	const text = (value: string | undefined) => {
		if (!value || value.trim().length === 0) return null;

		return interpolateTemplate(value, resolve);
	};

	const calls: string[] = [];

	const title = text(preset.title);
	if (title) calls.push(`.setTitle(${title})`);

	const description = text(preset.description);
	if (description) calls.push(`.setDescription(${description})`);

	const color = text(preset.color);
	if (color) calls.push(`.setColor(${color})`);

	const titleUrl = text(preset.titleUrl);
	if (titleUrl) calls.push(`.setURL(${titleUrl})`);

	const authorName = text(preset.author?.name);
	if (authorName) {
		const fields = [`name: ${authorName}`];

		const iconUrl = text(preset.author?.iconUrl);
		const url = text(preset.author?.url);

		if (iconUrl) fields.push(`iconURL: ${iconUrl}`);
		if (url) fields.push(`url: ${url}`);

		calls.push(`.setAuthor({ ${fields.join(", ")} })`);
	}

	const footerText = text(preset.footer?.text);
	if (footerText) {
		const fields = [`text: ${footerText}`];

		const iconUrl = text(preset.footer?.iconUrl);
		if (iconUrl) fields.push(`iconURL: ${iconUrl}`);

		calls.push(`.setFooter({ ${fields.join(", ")} })`);
	}

	if (preset.timestamp === true) calls.push(".setTimestamp()");

	const thumbnail = text(preset.thumbnail);
	if (thumbnail) calls.push(`.setThumbnail(${thumbnail})`);

	const image = text(preset.image);
	if (image) calls.push(`.setImage(${image})`);

	const fields = preset.fields
		.filter(
			(field) => field.name.trim().length > 0 || field.value.trim().length > 0,
		)
		.map(
			(field) =>
				`{ name: ${interpolateTemplate(field.name, resolve)}, value: ${interpolateTemplate(field.value, resolve)}, inline: ${field.inline === true} }`,
		);

	if (fields.length > 0) calls.push(`.addFields(${fields.join(", ")})`);

	if (calls.length === 0) return "new DisFlowDJS.EmbedBuilder()";

	return `(new DisFlowDJS.EmbedBuilder()${calls.join("")})`;
}
