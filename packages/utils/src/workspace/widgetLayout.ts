import {
	type IWidget,
	LGraphCanvas,
	LGraphNode,
	LiteGraph,
	type Vector2,
} from "litegraph.js";
import { EDITOR_FONT_FAMILY } from "./theme";

/**
 * Litegraph draws `text` widgets on a single row: the label on the left and the
 * value right-aligned on the right. Long labels and long values therefore
 * collide in the middle of the widget.
 *
 * This module replaces text widgets with a small custom widget type that draws
 * the label on its own line and wraps the value underneath it. `computeSize`
 * reports the wrapped height, so the node can grow to fit the content.
 */
const TEXT_WIDGET_TYPE = "disflow-text";

type TextWidgetOptions = {
	property?: string;
	multiline?: boolean;
	[key: string]: unknown;
};

type TextWidget = IWidget<string> & {
	label?: string;
	disabled?: boolean;
	width?: number;
	options?: TextWidgetOptions;
};

type WidgetNode = LGraphNode & { widgets?: TextWidget[] };

type WidgetColors = {
	WIDGET_BGCOLOR: string;
	WIDGET_OUTLINE_COLOR: string;
	WIDGET_TEXT_COLOR: string;
	WIDGET_SECONDARY_TEXT_COLOR: string;
};

type Prompt = (
	this: LGraphCanvas,
	title: string,
	value: unknown,
	callback: (value: string) => void,
	event: MouseEvent,
	multiline?: boolean,
) => HTMLDivElement;

interface TextLayout {
	labelLines: string[];
	valueLines: string[];
	boxTop: number;
	boxHeight: number;
	boxWidth: number;
	height: number;
}

const MARGIN = 15;
const TEXT_PADDING = 15;
const VALUE_PADDING_Y = 4;
const LABEL_GAP = 2;
const WIDGET_GAP = 4;
const BOTTOM_MARGIN = 8;

const layoutCache = new WeakMap<
	TextWidget,
	{ width: number; label: string; value: string; layout: TextLayout }
>();

let measureContext: CanvasRenderingContext2D | null | undefined;
let measureFont = "";
let activeCanvas: LGraphCanvas | undefined;
let installed = false;

function lineHeight() {
	return Math.round(LiteGraph.NODE_TEXT_SIZE * 1.4);
}

function getMeasureContext() {
	if (measureContext !== undefined) return measureContext;
	if (typeof document === "undefined") return null;

	try {
		const canvas = document.createElement("canvas");
		const ctx = canvas.getContext("2d");

		measureContext = ctx;
	} catch {
		measureContext = null;
	}

	return measureContext;
}

function measureText(text: string) {
	const ctx = getMeasureContext();

	if (ctx) {
		const font = `normal ${LiteGraph.NODE_TEXT_SIZE}px ${EDITOR_FONT_FAMILY}`;

		if (measureFont !== font) {
			ctx.font = font;
			measureFont = font;
		}

		return ctx.measureText(text).width;
	}

	// Fallback for environments without a canvas: same approximation litegraph
	// uses in `LGraphNode.computeSize`.
	return text.length * LiteGraph.NODE_TEXT_SIZE * 0.6;
}

let graphemeSegmenter: Intl.Segmenter | null | undefined;

/** Splits a string into user-perceived characters (emoji, accents, …). */
function splitGraphemes(text: string) {
	if (typeof Intl === "undefined" || !("Segmenter" in Intl)) {
		return Array.from(text);
	}

	graphemeSegmenter ??= new Intl.Segmenter(undefined, {
		granularity: "grapheme",
	});

	return Array.from(graphemeSegmenter.segment(text), (part) => part.segment);
}

/** Splits `word` into the longest prefix that fits and the remainder. */
function breakWord(word: string, maxWidth: number): [string, string] {
	const parts = splitGraphemes(word);
	let low = 1;
	let high = parts.length;

	while (low < high) {
		const middle = Math.ceil((low + high) / 2);

		if (measureText(parts.slice(0, middle).join("")) <= maxWidth) low = middle;
		else high = middle - 1;
	}

	return [parts.slice(0, low).join(""), parts.slice(low).join("")];
}

function wrapText(text: string, maxWidth: number) {
	const lines: string[] = [];
	const width = Math.max(1, maxWidth);

	for (const paragraph of text.split(/\r?\n/)) {
		if (!paragraph) {
			lines.push("");
			continue;
		}

		let line = "";

		for (const rawWord of paragraph.split(/\s+/)) {
			let word = rawWord;
			if (!word) continue;

			// Values can be URLs or paths without spaces. Break them instead of
			// letting them overflow the widget.
			while (measureText(word) > width) {
				const [head, tail] = breakWord(word, width);

				if (line) {
					lines.push(line);
					line = "";
				}

				lines.push(head);
				word = tail;
			}

			const candidate = line ? `${line} ${word}` : word;

			if (measureText(candidate) <= width) {
				line = candidate;
			} else {
				lines.push(line);
				line = word;
			}
		}

		lines.push(line);
	}

	return lines.length > 0 ? lines : [""];
}

function layoutText(widget: TextWidget, width: number): TextLayout {
	const label = String(widget.label ?? widget.name ?? "");
	const value = String(widget.value ?? "");
	const cached = layoutCache.get(widget);

	if (
		cached &&
		cached.width === width &&
		cached.label === label &&
		cached.value === value
	) {
		return cached.layout;
	}

	const rowHeight = lineHeight();
	const boxWidth = Math.max(1, width - MARGIN * 2);
	const textWidth = Math.max(1, boxWidth - TEXT_PADDING * 2);
	// Labels sit above the field, so they are aligned with its left edge rather
	// than with the text inside it.
	const labelLines = label ? wrapText(label, boxWidth) : [];
	const valueLines = wrapText(value, textWidth);

	const boxTop = label ? labelLines.length * rowHeight + LABEL_GAP : 0;
	const boxHeight = valueLines.length * rowHeight + VALUE_PADDING_Y * 2;
	const layout: TextLayout = {
		labelLines,
		valueLines,
		boxTop,
		boxHeight,
		boxWidth,
		height: boxTop + boxHeight,
	};

	layoutCache.set(widget, { width, label, value, layout });

	return layout;
}

function drawTextWidget(
	widget: TextWidget,
	ctx: CanvasRenderingContext2D,
	_node: LGraphNode,
	width: number,
	y: number,
) {
	const layout = layoutText(widget, width);
	const colors = LiteGraph as unknown as WidgetColors;
	const showText = (activeCanvas?.ds.scale ?? 1) > 0.5;

	ctx.save();
	ctx.strokeStyle = colors.WIDGET_OUTLINE_COLOR;
	ctx.fillStyle = colors.WIDGET_BGCOLOR;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";

	ctx.beginPath();
	ctx.roundRect(MARGIN, y + layout.boxTop, layout.boxWidth, layout.boxHeight, [
		Math.min(LiteGraph.NODE_WIDGET_HEIGHT / 2, layout.boxHeight / 2),
	]);
	ctx.fill();

	if (!showText) {
		ctx.restore();
		return;
	}

	if (!widget.disabled) ctx.stroke();

	const rowHeight = lineHeight();
	const labelX = MARGIN;
	const valueX = MARGIN + TEXT_PADDING;

	ctx.font =
		activeCanvas?.inner_text_font ||
		`normal ${LiteGraph.NODE_TEXT_SIZE}px ${EDITOR_FONT_FAMILY}`;

	if (layout.labelLines.length > 0) {
		ctx.fillStyle = colors.WIDGET_SECONDARY_TEXT_COLOR;

		for (let index = 0; index < layout.labelLines.length; index++) {
			ctx.fillText(
				layout.labelLines[index],
				labelX,
				y + index * rowHeight + rowHeight / 2,
			);
		}
	}

	ctx.fillStyle = colors.WIDGET_TEXT_COLOR;

	for (let index = 0; index < layout.valueLines.length; index++) {
		ctx.fillText(
			layout.valueLines[index],
			valueX,
			y + layout.boxTop + VALUE_PADDING_Y + index * rowHeight + rowHeight / 2,
		);
	}

	ctx.restore();
}

function openTextPrompt(
	widget: TextWidget,
	node: LGraphNode,
	event: MouseEvent,
	pos: Vector2,
) {
	if (!event.type.endsWith("down")) return false;

	const canvas = node.graph?.list_of_graphcanvas?.[0];
	if (!canvas) return false;

	const options = widget.options;
	const prompt = canvas.prompt as unknown as Prompt;

	prompt.call(
		canvas,
		"Value",
		widget.value,
		(value) => {
			widget.value = value;

			if (
				options?.property &&
				node.properties?.[options.property] !== undefined
			) {
				node.setProperty(options.property, value);
			}

			widget.callback?.(value, canvas, node, pos, event);
			canvas.setDirty(true, true);
		},
		event,
		Boolean(options?.multiline),
	);

	return true;
}

function decorateTextWidget(widget: TextWidget) {
	widget.type = TEXT_WIDGET_TYPE as TextWidget["type"];

	widget.computeSize = (width) => [width, layoutText(widget, width).height];
	widget.draw = (ctx, node, width, y) =>
		drawTextWidget(widget, ctx, node, width, y);
	widget.mouse = (event, pos, node) => openTextPrompt(widget, node, event, pos);
}

function isTextWidget(widget: IWidget | null): widget is TextWidget {
	return widget?.type === TEXT_WIDGET_TYPE;
}

/**
 * Grows a node when its wrapped widgets no longer fit inside the stored height.
 *
 * Nodes loaded from older graphs were sized for the single-row widget layout,
 * so their height has to be corrected before the widget can be drawn.
 */
function fitNodeHeight(canvas: LGraphCanvas, node: LGraphNode, startY: number) {
	const widgets = (node as WidgetNode).widgets;
	if (!widgets?.some(isTextWidget)) return;

	const width = node.size[0];
	let bottom = startY + 2;

	for (const widget of widgets) {
		if (!widget) continue;

		const height = widget.computeSize
			? widget.computeSize(width)[1]
			: LiteGraph.NODE_WIDGET_HEIGHT;

		bottom += height + WIDGET_GAP;
	}

	bottom += BOTTOM_MARGIN;

	if (bottom <= node.size[1]) return;

	node.size[1] = bottom;
	canvas.setDirty(true, true);
}

type AddWidget = (
	this: LGraphNode,
	type: string,
	name: string,
	value: unknown,
	callback?: unknown,
	options?: unknown,
) => IWidget;

type DrawNodeWidgets = (
	this: LGraphCanvas,
	node: LGraphNode,
	posY: number,
	ctx: CanvasRenderingContext2D,
	activeWidget: object,
) => void;

export function installWidgetLayout() {
	if (installed) return;
	installed = true;

	const originalAddWidget = LGraphNode.prototype
		.addWidget as unknown as AddWidget;

	LGraphNode.prototype.addWidget = function (
		this: LGraphNode,
		type: string,
		name: string,
		value: unknown,
		callback?: unknown,
		options?: unknown,
	) {
		const widget = originalAddWidget.call(
			this,
			type,
			name,
			value,
			callback,
			options,
		);

		if (widget.type === "text" || widget.type === "string") {
			decorateTextWidget(widget as TextWidget);
			this.setSize(this.computeSize());
		}

		return widget;
	} as unknown as typeof LGraphNode.prototype.addWidget;

	const originalDrawNodeWidgets = LGraphCanvas.prototype
		.drawNodeWidgets as DrawNodeWidgets;

	LGraphCanvas.prototype.drawNodeWidgets = function (
		this: LGraphCanvas,
		node: LGraphNode,
		posY: number,
		ctx: CanvasRenderingContext2D,
		activeWidget: object,
	) {
		const previousCanvas = activeCanvas;
		activeCanvas = this;

		try {
			fitNodeHeight(this, node, posY);
			originalDrawNodeWidgets.call(this, node, posY, ctx, activeWidget);
		} finally {
			activeCanvas = previousCanvas;
		}
	};
}
