/**
 * The entire file is for user made embeds to be translated into nodes
 * When user makes an embed, the values in the field gets tokenized and turned
 * into inputs. This file is a helper
 */
import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import type { EmbedPreset } from "@disflow-team/local-data";
import type { INodeInputSlot } from "litegraph.js";
import { embedPresetToCode } from "$lib/embeds/codegen";
import {
	EMBED_PRESET_CATEGORY,
	embedPresetReferenceName,
} from "$lib/embeds/graph";
import { embedPlaceholderNames } from "$lib/embeds/template";
import { NodeCategoryColor } from "../Colors";
import type { NodeClass } from "../types";

type StoredInput = {
	name?: unknown;
	link?: unknown;
	type?: unknown;
};

function asStoredInputs(value: unknown): StoredInput[] {
	return Array.isArray(value) ? (value as StoredInput[]) : [];
}

function ensurePlaceholderInputs(node: BaseNode, names: string[]) {
	for (const name of names) {
		if (node.inputs.some((input) => input.name === name)) continue;

		// Placeholder values are emitted with `String(...)`, so any data type
		// (a number such as the bot ping, a date, …) is valid.
		node.addInput(name, FlowIOTypes.Any);
	}
}

function reconcilePresetInputs(
	node: BaseNode,
	names: string[],
	info?: unknown,
) {
	const saved = asStoredInputs(
		(info as { inputs?: unknown } | undefined)?.inputs ?? node.inputs,
	);
	const current = node.inputs;

	const byName = new Map<string, { input: StoredInput; index: number }>();
	saved.forEach((input, index) => {
		if (typeof input.name !== "string") return;
		byName.set(input.name, { input, index });
	});

	const next: INodeInputSlot[] = [];
	const moved = new Map<number, number>();

	for (const name of names) {
		const found = byName.get(name);

		if (found) {
			const input = found.input as INodeInputSlot;

			// Presets saved before placeholder sockets accepted any value are
			// still typed as String; widen them so existing graphs can connect
			// numbers and other values without being re-created.
			input.type = FlowIOTypes.Any;

			moved.set(found.index, next.length);
			next.push(input);
			byName.delete(name);
			continue;
		}

		next.push({ name, type: FlowIOTypes.Any, link: null });
	}

	const placed = new Set(names);
	saved.forEach((input, index) => {
		if (typeof input.name === "string" && placed.has(input.name)) return;

		moved.set(index, next.length);
		next.push(input as INodeInputSlot);
	});

	node.inputs = next;

	if (node.graph) {
		for (const [oldIndex, newIndex] of moved) {
			const input = next[newIndex] ?? current[oldIndex];
			const linkId = input?.link;

			if (typeof linkId !== "number") continue;

			const link = node.graph.links[linkId];
			if (!link) continue;

			link.target_id = node.id;
			link.target_slot = newIndex;
		}
	}

	const computed = node.computeSize();
	node.setSize([
		Math.max(240, node.size[0], computed[0]),
		Math.max(node.size[1], computed[1]),
	]);
}

export function createEmbedPresetNode(preset: EmbedPreset): NodeClass {
	const inputNames = embedPlaceholderNames(preset);

	return class EmbedPresetNode extends BaseNode {
		static title = preset.name;
		static category = EMBED_PRESET_CATEGORY;
		static noFlows = true;

		static buildReferenceName() {
			return embedPresetReferenceName(preset.id);
		}

		buildReferenceName() {
			return embedPresetReferenceName(preset.id);
		}

		protected onBuild(): void {
			this.setNodeColor(NodeCategoryColor.EmbedPresets);

			ensurePlaceholderInputs(this, inputNames);
			this.addOutput("Embed", FlowIOTypes.Object);

			if (this.size[0] < 240) this.setSize([240, this.size[1]]);
		}

		onConfigure(info?: unknown): void {
			reconcilePresetInputs(this, inputNames, info);
		}

		nodeToCode(generator: BaseGenerator): string {
			return embedPresetToCode(generator, this, preset);
		}
	};
}

export function createMissingEmbedPresetNode(id: string): NodeClass {
	// useful for when user deletes an embed. crash the generator
	return class MissingEmbedPresetNode extends BaseNode {
		static title = "Missing embed preset";
		static category = EMBED_PRESET_CATEGORY;
		static noFlows = true;

		static buildReferenceName() {
			return embedPresetReferenceName(id);
		}

		buildReferenceName() {
			return embedPresetReferenceName(id);
		}

		protected onBuild(): void {
			this.setNodeColor(NodeCategoryColor.Events);
			this.addOutput("Embed", FlowIOTypes.Object);
		}

		nodeToCode(): string {
			throw new Error(`The embed preset "${id}" no longer exists.`);
		}
	};
}
