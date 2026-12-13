<script lang="ts">
import { FlowIOTypes, OnProgramStartNode } from "@disflow-team/code-gen";
import { createEditor, destroyEditor, fitView } from "@disflow-team/utils";
import Maximize2 from "@lucide/svelte/icons/maximize-2";
import { onMount } from "svelte";
import "litegraph.js/css/litegraph.css";
import { type LGraph, LGraphCanvas, LiteGraph } from "litegraph.js";
import { Button } from "$lib/Components/ui/button";
import * as Nodes from "./Nodes";
import { FlowIOColor, NodeCategoryColor } from "./Nodes/Colors";
import type { NodeClass } from "./Nodes/types";
import { editorNotices } from "./notifications";
import { installRenameAsYouType } from "./renameAsYouType";

const originalAddItem = LiteGraph.ContextMenu.prototype.addItem;

const {
	initialLoad,
	nodes = Object.values(Nodes),
	root,
	onSave,
	focusNodeId,
}: {
	initialLoad?: ReturnType<LGraph["serialize"]>;
	nodes?: NodeClass[];
	root?: NodeClass;
	onSave?: (data: ReturnType<LGraph["serialize"]>) => void | Promise<void>;
	focusNodeId?: string | number | null;
} = $props();

LiteGraph.ContextMenu.prototype.addItem = function (name, value, options) {
	const element = originalAddItem.call(this, name, value, options) as
		| HTMLDivElement
		| undefined;

	if (element?.classList.contains("has_submenu")) {
		const key = name.replaceAll(" ", "");
		if (key in NodeCategoryColor) {
			const color = NodeCategoryColor[key as keyof typeof NodeCategoryColor];
			element.style.borderRightColor = color;
		}
	}

	return element;
};

let saving = $state(false);
let saveError = $state<string | null>(null);

let canvas: HTMLCanvasElement;

let editorGraph: LGraph | undefined;
let editorCanvas: LGraphCanvas | undefined;

/** The event/command editors park their On Start root off-screen. */
function isParked(node: { pos: [number, number] }) {
	return node.pos[0] < -1000 && node.pos[1] < -1000;
}

function fitToNodes() {
	if (!editorCanvas || !editorGraph) return;

	fitView(editorCanvas, editorGraph, { ignore: isParked });
}

let highlightNodeId: number | null = null;
let highlightUntil = 0;
let highlightTimer: ReturnType<typeof setTimeout> | undefined;

function focusNode(c: LGraphCanvas, graph: LGraph, rawId: string | number) {
	const id = Number(rawId);
	if (!Number.isFinite(id)) return;

	const node = graph.getNodeById(id);
	if (!node) return;

	c.centerOnNode(node);
	c.deselectAllNodes();
	c.selectNodes([node]);
	c.setDirty(true, true);

	highlightNodeId = node.id;
	highlightUntil = performance.now() + 6000;

	if (highlightTimer) clearTimeout(highlightTimer);

	highlightTimer = setTimeout(() => {
		highlightNodeId = null;
		highlightUntil = 0;
		c.setDirty(true, true);
	}, 6000);
}

let flowColors: Record<string, string> = {};

const flowValues = Object.values(FlowIOTypes);
Object.keys(FlowIOTypes).forEach((v, i) => {
	// @ts-expect-error
	flowColors[flowValues[i]] = FlowIOColor[v];
});

onMount(() => {
	installRenameAsYouType();

	LiteGraph.clearRegisteredTypes();

	const registeredTypes = new Set<string>(["Events/Start"]);

	LiteGraph.registerNodeType("Events/Start", OnProgramStartNode);

	for (const Node of nodes) {
		const key = Node.buildReferenceName();
		if (registeredTypes.has(key)) continue;

		LiteGraph.registerNodeType(key, Node);
		registeredTypes.add(key);
	}

	if (root) {
		const key = root.buildReferenceName();
		if (!registeredTypes.has(key)) {
			LiteGraph.registerNodeType(key, root);
			registeredTypes.add(key);
		}
	}

	const initialRect = canvas.getBoundingClientRect();
	canvas.width = Math.max(1, Math.round(initialRect.width));
	canvas.height = Math.max(1, Math.round(initialRect.height));

	const { graph, canvas: c } = createEditor(
		canvas,
		{},
		{
			autoresize: false,
		},
		{ maxFps: 60 },
	);

	// The canvas is sized by CSS, so layout changes alter its display box
	// without touching the drawing buffer. Keep both in sync.
	const resizeCanvas = () => {
		const box = canvas.getBoundingClientRect();
		const width = Math.max(1, Math.round(box.width));
		const height = Math.max(1, Math.round(box.height));

		if (width === canvas.width && height === canvas.height) return;

		c.resize(width, height);
	};

	const resizeObserver = new ResizeObserver(resizeCanvas);
	resizeObserver.observe(canvas);

	editorGraph = graph;
	editorCanvas = c;

	const previousForeground = c.onDrawForeground;

	c.onDrawForeground = (ctx, area) => {
		previousForeground?.(ctx, area);

		if (highlightNodeId === null || performance.now() > highlightUntil) return;

		const node = graph.getNodeById(highlightNodeId);
		if (!node) return;

		const pulse = 0.45 + 0.25 * Math.sin(performance.now() / 160);
		const margin = 6;
		const width = node.size[0] + margin * 2;
		const height = node.size[1] + LiteGraph.NODE_TITLE_HEIGHT + margin * 2;

		ctx.save();
		ctx.shadowColor = "rgba(248, 113, 113, 0.5)";
		ctx.shadowBlur = 18;
		ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
		ctx.lineWidth = 2.5;
		ctx.strokeRect(
			node.pos[0] - margin,
			node.pos[1] - LiteGraph.NODE_TITLE_HEIGHT - margin,
			width,
			height,
		);
		ctx.restore();
	};

	c.zoom_modify_alpha = false;

	Object.assign(LGraphCanvas.link_type_colors, flowColors);

	if (initialLoad) {
		graph.configure(initialLoad, false);
	} else if (
		// @ts-expect-error Graph contains the "private" property _nodes
		graph._nodes.length === 0
	) {
		const start = new OnProgramStartNode();

		if (root) {
			// graphToCode requires an On Start root; keep it out of the way for
			// per-event/per-command editors.
			start.pos = [-1400, -1400];
			graph.add(start);

			const eventRoot = new root();

			eventRoot.pos = [canvas.width / 4, canvas.height / 2];
			graph.add(eventRoot);
		} else {
			start.pos = [canvas.width / 4, canvas.height / 2];
			graph.add(start);
		}
	}

	fitToNodes();

	if (focusNodeId !== null && focusNodeId !== undefined && focusNodeId !== "")
		focusNode(c, graph, focusNodeId);

	const closeContextMenus = () => {
		// `closeAllContextMenus` lives on the LiteGraph namespace at runtime, but
		// the shipped typings only declare it on `ContextMenu`.
		const closeAll = (
			LiteGraph as unknown as {
				closeAllContextMenus?: (target: Window) => void;
			}
		).closeAllContextMenus;

		closeAll?.(window);
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			closeContextMenus();
			return;
		}

		if (event.key.toLowerCase() !== "f" || event.ctrlKey || event.metaKey) return;
		if (
			event.target instanceof HTMLElement &&
			event.target.closest("input, textarea, [contenteditable]")
		)
			return;

		fitToNodes();
	};

	// Litegraph menus are appended to <body> and only close when the canvas is
	// clicked. Dismiss them when the user clicks anywhere outside a menu, and
	// remember which menu item opened the current submenu.
	let menuSourceItem: HTMLElement | null = null;
	let menuAnchor = { x: 0, y: 0 };

	const menuItemFrom = (target: EventTarget | null) => {
		if (!(target instanceof Element)) return null;

		const item = target.closest(".litemenu-entry");
		return item instanceof HTMLElement ? item : null;
	};

	const onMouseOver = (event: MouseEvent) => {
		const item = menuItemFrom(event.target);
		if (item) menuSourceItem = item;
	};

	const onMouseDown = (event: MouseEvent) => {
		menuAnchor = { x: event.clientX, y: event.clientY };

		const item = menuItemFrom(event.target);

		if (item) {
			menuSourceItem = item;
			return;
		}

		menuSourceItem = null;
		closeContextMenus();
	};

	// Litegraph clamps menus against document.body (which is shorter than the
	// viewport here) and positions nested "Add Node" submenus from a stale
	// event, so they can appear far away from the item that opened them.
	// Re-anchor and clamp every menu as it is added instead.
	const positionMenu = (menu: HTMLElement) => {
		const margin = 8;
		const rect = menu.getBoundingClientRect();
		let left = Number.parseFloat(menu.style.left) || 0;
		let top = Number.parseFloat(menu.style.top) || 0;

		if (menuSourceItem?.isConnected) {
			const itemRect = menuSourceItem.getBoundingClientRect();
			left = itemRect.right;
			top = itemRect.top;
		} else {
			// Litegraph anchored this menu to the cursor but then clamped it
			// against document.body. Re-anchor to the click and clamp against
			// the actual viewport instead.
			const hasTitle = menu.querySelector(".litemenu-title") !== null;
			left = menuAnchor.x - 10;
			top = menuAnchor.y - 10 - (hasTitle ? 20 : 0);
		}

		if (left + rect.width + margin > window.innerWidth) {
			left = menuSourceItem
				? menuSourceItem.getBoundingClientRect().left - rect.width
				: window.innerWidth - rect.width - margin;
		}

		if (top + rect.height + margin > window.innerHeight) {
			top = window.innerHeight - rect.height - margin;
		}

		menu.style.left = `${Math.max(margin, Math.round(left))}px`;
		menu.style.top = `${Math.max(margin, Math.round(top))}px`;
	};

	const menuObserver = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			for (const node of mutation.addedNodes) {
				if (node instanceof HTMLElement && node.matches(".litecontextmenu"))
					positionMenu(node);
			}
		}
	});

	menuObserver.observe(document.body, { childList: true });

	window.addEventListener("keydown", onKeyDown);
	document.addEventListener("mouseover", onMouseOver, true);
	document.addEventListener("mousedown", onMouseDown, true);

	return () => {
		window.removeEventListener("keydown", onKeyDown);
		document.removeEventListener("mouseover", onMouseOver, true);
		document.removeEventListener("mousedown", onMouseDown, true);
		menuObserver.disconnect();
		closeContextMenus();
		resizeObserver.disconnect();
		if (highlightTimer) clearTimeout(highlightTimer);
		c.onDrawForeground = previousForeground;
		destroyEditor(c);
		editorGraph = undefined;
		editorCanvas = undefined;
	};
});

async function saveGraph() {
	if (!onSave || !editorGraph) return;

	saving = true;
	saveError = null;

	try {
		await onSave(editorGraph.serialize());
	} catch (cause) {
		saveError =
			cause instanceof Error ? cause.message : "Unable to save this graph.";
	} finally {
		saving = false;
	}
}
</script>

<!--
	`litegraph` is required here: litegraph appends its node panel, dialogs and
	search boxes to the canvas parent and styles them with `.litegraph .dialog`
	selectors. Without the class those rules never match, leaving the panel
	unstyled and overflowing the canvas.
-->
<div class="litegraph relative flex h-full w-full">
	<div class="absolute top-4 right-4 z-20 flex flex-col items-end gap-2">
		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				onclick={fitToNodes}
				title="Fit view (F)"
				aria-label="Fit view"
			>
				<Maximize2 class="size-3.5" />
			</Button>
			{#if onSave}
				<Button
					variant="outline"
					size="sm"
					disabled={saving}
					onclick={saveGraph}
				>
					{saving ? "Saving…" : "Save"}
				</Button>
			{/if}
		</div>
		{#if saveError}
			<p
				class="max-w-xs rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-right text-xs text-red-300"
			>
				{saveError}
			</p>
		{/if}
	</div>
	<canvas bind:this={canvas} class="h-full w-full"></canvas>

	{#if $editorNotices.length > 0}
		<div
			class="pointer-events-none absolute right-4 bottom-4 z-30 flex w-72 flex-col gap-2"
		>
			{#each $editorNotices as notice (notice.id)}
				<div
					class="pointer-events-auto rounded-lg border border-blue-500/25 bg-card/95 px-3 py-2 shadow-xl backdrop-blur"
				>
					<p class="text-xs font-medium text-blue-300">{notice.title}</p>
					<p class="mt-0.5 text-xs text-muted-foreground">{notice.message}</p>
				</div>
			{/each}
		</div>
	{/if}
</div>
