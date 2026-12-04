import {
	type BaseGenerator,
	type BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { inputOrText, jsonOrNull } from "../helpers";

/**
 * Adds the widgets shared by every auto-populated select menu node.
 *
 * The custom id is input 0; the rest are widget-only because they are almost
 * always static configuration.
 */
export function addSelectMenuOptions(node: BaseNode): void {
	node.addProperty("customId", "menu", FlowIOTypes.String);
	node.addWidget(
		"text",
		"Custom ID",
		"menu",
		(value: string) => {
			node.properties.customId = value;
		},
		{ property: "customId" },
	);

	node.addProperty("placeholder", "", FlowIOTypes.String);
	node.addWidget(
		"text",
		"Placeholder",
		"",
		(value: string) => {
			node.properties.placeholder = value;
		},
		{ property: "placeholder" },
	);

	node.addProperty("minValues", 1, FlowIOTypes.Number);
	node.addWidget(
		"number",
		"Min Values",
		1,
		(value: number) => {
			node.properties.minValues = value;
		},
		{ property: "minValues" },
	);

	node.addProperty("maxValues", 1, FlowIOTypes.Number);
	node.addWidget(
		"number",
		"Max Values",
		1,
		(value: number) => {
			node.properties.maxValues = value;
		},
		{ property: "maxValues" },
	);

	node.addProperty("disabled", false, FlowIOTypes.Boolean);
	node.addWidget(
		"toggle",
		"Disabled",
		false,
		(value: boolean) => {
			node.properties.disabled = value;
		},
		{ property: "disabled" },
	);
}

/** Builds the common select-menu chain for a specific discord.js builder. */
export function selectMenuCode(
	builder: string,
	generator: BaseGenerator,
	node: BaseNode,
): string {
	const customId = inputOrText(generator, node, 0, "customId");

	let code = `new DisFlowDJS.${builder}().setCustomId(${customId})`;

	const placeholder = jsonOrNull(node.properties.placeholder);
	if (placeholder) code += `.setPlaceholder(${placeholder})`;

	const min = Number(node.properties.minValues);
	const max = Number(node.properties.maxValues);

	if (Number.isFinite(min) && min > 0) code += `.setMinValues(${min})`;
	if (Number.isFinite(max) && max > 0) code += `.setMaxValues(${max})`;
	if (node.properties.disabled === true) code += `.setDisabled(true)`;

	return code;
}
