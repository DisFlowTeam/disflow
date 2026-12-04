import {
	type BaseGenerator,
	type BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";

/**
 * Words that cannot be used as a binding name in generated code.
 * thanks https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar
 */
const RESERVED_WORDS = new Set([
	"arguments",
	"await",
	"break",
	"case",
	"catch",
	"class",
	"const",
	"continue",
	"debugger",
	"default",
	"delete",
	"do",
	"else",
	"enum",
	"eval",
	"export",
	"extends",
	"false",
	"finally",
	"for",
	"function",
	"if",
	"implements",
	"import",
	"in",
	"instanceof",
	"interface",
	"let",
	"new",
	"null",
	"package",
	"private",
	"protected",
	"public",
	"return",
	"static",
	"super",
	"switch",
	"this",
	"throw",
	"true",
	"try",
	"typeof",
	"undefined",
	"var",
	"void",
	"while",
	"with",
	"yield",
]);

/**
 * Text to javascript identifier
 * e.g. "hello world" -> hello_world
 */
export function toIdentifier(name: unknown, fallback = "myVariable"): string {
	const cleaned = String(name ?? "")
		.trim()
		.replace(/[^\p{ID_Continue}$]+/gu, "_");

	if (cleaned.length === 0) return fallback;

	const prefixed = /^[\p{ID_Start}$_]/u.test(cleaned) ? cleaned : `_${cleaned}`;

	return RESERVED_WORDS.has(prefixed) ? `_${prefixed}` : prefixed;
}

/**
 * Resolve a text input, falling back to a widget property when nothing is connected.
 * Always returns a JavaScript expression.
 */
export function inputOrText(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex: number,
	property: string,
): string {
	if (node.inputs[inputIndex]?.link != null) {
		return generator.valueToCode(node, inputIndex);
	}

	return JSON.stringify(String(node.properties[property] ?? ""));
}

/**
 * Resolve a text input as a string expression, falling back to a widget
 * property when nothing is connected. Non-string inputs are coerced with
 * `String(...)` so string methods never receive a number or an object.
 */
export function inputOrString(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex: number,
	property: string,
): string {
	if (node.inputs[inputIndex]?.link != null) {
		const value = generator.valueToCode(node, inputIndex);

		return node.getInputDataType(inputIndex) === FlowIOTypes.String
			? value
			: `String(${value})`;
	}

	return JSON.stringify(String(node.properties[property] ?? ""));
}

/**
 * Resolve a connected input to its generated expression, or null when the
 * socket is empty. Useful for optional object inputs such as an action row.
 */
export function connectedInput(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex: number,
): string | null {
	return node.inputs[inputIndex]?.link != null
		? generator.valueToCode(node, inputIndex)
		: null;
}

export interface MessagePayloadInputs {
	content: string;
	hasContent: boolean;
	row: string | null;
	embed: string | null;
}

/**
 * Resolve the content, row and embed sockets shared by message send, reply and
 * edit nodes. The indexes are the litegraph input slots after the implicit
 * Exec pin.
 */
export function messageInputs(
	generator: BaseGenerator,
	node: BaseNode,
	contentIndex: number,
	contentProperty: string,
	rowIndex: number,
	embedIndex: number,
): MessagePayloadInputs {
	const hasContent =
		node.inputs[contentIndex]?.link != null ||
		String(node.properties[contentProperty] ?? "").trim().length > 0;

	return {
		content: inputOrString(generator, node, contentIndex, contentProperty),
		hasContent,
		row: connectedInput(generator, node, rowIndex),
		embed: connectedInput(generator, node, embedIndex),
	};
}

/**
 * Build `content`, `embeds` and `components` option fields for a message.
 * `forceContent` keeps `content: ""` for callers that must always send content,
 * matching the old single-string behaviour.
 */
export function messageFields(
	payload: MessagePayloadInputs,
	options: { forceContent?: boolean } = {},
): string[] {
	const fields: string[] = [];

	if (payload.hasContent || options.forceContent) {
		fields.push(`content: ${payload.content}`);
	}

	if (payload.embed) fields.push(`embeds: [${payload.embed}]`);
	if (payload.row) fields.push(`components: [${payload.row}]`);

	return fields;
}

/**
 * Resolve an embed input, starting a fresh `EmbedBuilder` when nothing is
 * connected. Lets every embed setter be used on its own or chained.
 */
export function embedBase(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex = 0,
): string {
	return (
		connectedInput(generator, node, inputIndex) ??
		"new DisFlowDJS.EmbedBuilder()"
	);
}

/**
 * Like inputOrText, but returns null when the widget is empty and no input is
 * connected. Useful for optional API arguments such as kick/ban reasons.
 */
export function inputOrTextOrNull(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex: number,
	property: string,
): string | null {
	if (node.inputs[inputIndex]?.link != null) {
		return generator.valueToCode(node, inputIndex);
	}

	const value = String(node.properties[property] ?? "").trim();

	return value.length > 0 ? JSON.stringify(value) : null;
}

/**
 * Resolve a numeric input, falling back to a number widget property when
 * nothing is connected. Always returns a JavaScript expression.
 */
export function inputOrNumber(
	generator: BaseGenerator,
	node: BaseNode,
	inputIndex: number,
	property: string,
	fallback = 0,
): string {
	if (node.inputs[inputIndex]?.link != null) {
		return generator.valueToCode(node, inputIndex);
	}

	const value = Number(node.properties[property]);

	return `${Number.isFinite(value) ? value : fallback}`;
}

/**
 * JSON-encode a widget value, or return null when the widget is empty.
 * Used for optional discord.js options that must be omitted entirely.
 */
export function jsonOrNull(value: unknown): string | null {
	const text = String(value ?? "").trim();

	return text.length > 0 ? JSON.stringify(text) : null;
}

export interface ParsedChoice {
	name: string;
	value: string;
}

/**
 * Parse a `Name=Value, Other=other` widget into choice pairs.
 * Entries without an `=` reuse the name as the value.
 */
export function parseChoices(source: unknown): ParsedChoice[] {
	return String(source ?? "")
		.split(",")
		.map((entry) => entry.trim())
		.filter(Boolean)
		.map((entry) => {
			const [namePart, ...valueParts] = entry.split("=");
			const name = namePart.trim();
			const value = valueParts.join("=").trim();

			return { name, value: value.length > 0 ? value : name };
		});
}
