import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import type { INodeInputSlot, IWidget } from "litegraph.js";
import {
	interpolateTemplate,
	placeholderNames,
	placeholderToken,
} from "$lib/placeholders";
import { NodeCategoryColor } from "../Colors";

const DEFAULT_CONTENT = "Your Text";

type StoredInput = {
	name?: unknown;
	link?: unknown;
	type?: unknown;
};

type WidgetNode = { widgets?: IWidget[] };

function storedInputs(value: unknown): StoredInput[] {
	return Array.isArray(value) ? (value as StoredInput[]) : [];
}

/** Turns a pre-template node (`A` + `B`) into `{{{A}}}{{{B}}}`. */
function legacyContent(
	properties: Record<string, unknown>,
	inputs: INodeInputSlot[],
): string {
	const part = (name: "A" | "B") => {
		const input = inputs.find((entry) => entry.name === name);

		return input && input.link != null
			? placeholderToken(name)
			: String(properties[name] ?? "");
	};

	return `${part("A")}${part("B")}`;
}

export class CreateText extends BaseNode {
	static title: string = "Create Text With";
	static category: string = "Text Tools";
	static noFlows: boolean = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.TextTools);
		this.addProperty("content", DEFAULT_CONTENT, FlowIOTypes.String);
		this.addOutput("Text", FlowIOTypes.String);

		this.addWidget(
			"text",
			"Content",
			DEFAULT_CONTENT,
			(v: string) => {
				this.properties.content = v;
				this.syncInputs(v);
			},
			{
				property: "content",
			},
		);

		this.syncInputs(DEFAULT_CONTENT);
	}

	onConfigure(info?: unknown): void {
		const properties = (
			info as { properties?: Record<string, unknown> } | undefined
		)?.properties;

		// Migrate nodes saved before the content template existed.
		if (
			properties &&
			!("content" in properties) &&
			("A" in properties || "B" in properties)
		) {
			this.properties.content = legacyContent(this.properties, this.inputs);
			delete this.properties.A;
			delete this.properties.B;
			this.properties_info = this.properties_info.filter(
				(entry) => entry.name !== "A" && entry.name !== "B",
			);

			const contentWidget = (this as unknown as WidgetNode).widgets?.find(
				(widget) => widget.options?.property === "content",
			);

			if (contentWidget) contentWidget.value = this.properties.content;
		}

		if (!this.properties_info.some((entry) => entry.name === "content")) {
			this.properties_info.push({
				name: "content",
				type: FlowIOTypes.String,
				default_value: DEFAULT_CONTENT,
			});
		}

		this.syncInputs(String(this.properties.content ?? ""), info);
	}

	onPropertyChanged(name: string, value: unknown): void {
		if (name === "content") this.syncInputs(String(value ?? ""));
	}

	nodeToCode(generator: BaseGenerator): string {
		const content = String(this.properties.content ?? "");

		return interpolateTemplate(content, (name) => {
			const index = this.inputs.findIndex((input) => input.name === name);

			if (index < 0) return null;

			const input = this.inputs[index];
			if (input.link === null || input.link === undefined) return null;

			return generator.valueToCode(this, index);
		});
	}

	/**
	 * Keeps the node's inputs in sync with the `{{{name}}}` placeholders in the
	 * content template, preserving links on inputs that are still present.
	 */
	private syncInputs(content: string, info?: unknown): void {
		const names = placeholderNames(content);
		const saved = storedInputs(
			(info as { inputs?: unknown } | undefined)?.inputs ?? this.inputs,
		);
		const current = this.inputs;

		const byName = new Map<string, { input: StoredInput; index: number }>();

		saved.forEach((input, index) => {
			if (typeof input.name !== "string") return;
			byName.set(input.name, { input, index });
		});

		const next: INodeInputSlot[] = [];
		const moved = new Map<number, number>();
		const kept = new Set<number>();

		for (const name of names) {
			const found = byName.get(name);

			if (found) {
				moved.set(found.index, next.length);
				next.push(found.input as INodeInputSlot);
				kept.add(found.index);
				byName.delete(name);
				continue;
			}

			next.push({ name, type: FlowIOTypes.Any, link: null });
		}

		// Drop inputs whose placeholder was removed from the template.
		if (this.graph) {
			for (let index = current.length - 1; index >= 0; index--) {
				if (!kept.has(index)) this.disconnectInput(index);
			}
		}

		this.inputs = next;

		if (this.graph) {
			for (const [oldIndex, newIndex] of moved) {
				const input = next[newIndex] ?? current[oldIndex];
				const linkId = input?.link;

				if (typeof linkId !== "number") continue;

				const link = this.graph.links[linkId];
				if (!link) continue;

				link.target_id = this.id;
				link.target_slot = newIndex;
			}
		}

		const computed = this.computeSize();
		this.setSize([
			Math.max(this.size[0], computed[0]),
			Math.max(this.size[1], computed[1]),
		]);
		this.setDirtyCanvas(true, true);
	}
}
