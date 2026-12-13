import { LGraphCanvas, type LGraphNode, LiteGraph } from "litegraph.js";

/**
 * Litegraph draws the node title starting at `NODE_TITLE_HEIGHT` from the left
 * edge, but `computeSize` does not include that offset in its title width
 * estimate. Long titles therefore run past the right edge of the node.
 *
 * Widen the node on draw when necessary so titles always fit, including nodes
 * loaded from graphs saved before this check existed.
 */
const TITLE_RIGHT_PADDING = 10;

let installed = false;

function fitNodeTitle(
	canvas: LGraphCanvas,
	node: LGraphNode,
	ctx: CanvasRenderingContext2D,
) {
	if (node.flags?.collapsed) return;

	const title = String(node.getTitle() ?? "");
	if (!title) return;

	ctx.save();
	ctx.font = canvas.title_text_font;
	const titleWidth = ctx.measureText(title).width;
	ctx.restore();

	const required = Math.ceil(
		LiteGraph.NODE_TITLE_HEIGHT + titleWidth + TITLE_RIGHT_PADDING,
	);

	if (required <= node.size[0]) return;

	node.size[0] = required;
	canvas.setDirty(true, true);
}

type DrawNode = (
	this: LGraphCanvas,
	node: LGraphNode,
	ctx: CanvasRenderingContext2D,
) => void;

export function installNodeTitleFit() {
	if (installed) return;
	installed = true;

	const originalDrawNode = LGraphCanvas.prototype.drawNode as DrawNode;

	LGraphCanvas.prototype.drawNode = function (node, ctx) {
		fitNodeTitle(this, node, ctx);
		originalDrawNode.call(this, node, ctx);
	};
}
