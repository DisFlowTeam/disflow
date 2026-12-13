import { type IWidget, LGraphNode } from "litegraph.js";
import { describe, expect, it } from "vitest";
import { installWidgetLayout } from "../dist/index.mjs";

type WidgetNode = LGraphNode & { widgets?: IWidget[] };

describe("text widget layout", () => {
	it("replaces text widgets with a wrapping layout", () => {
		installWidgetLayout();

		const node = new LGraphNode("test") as WidgetNode;
		node.addWidget(
			"text",
			"Label",
			"lorem ipsum dolor sit amet, consectetur adipiscing elit",
			() => {},
		);

		const widget = node.widgets?.[0];
		expect(widget?.type).toBe("disflow-text");

		const wide = widget?.computeSize?.(400)[1] ?? 0;
		const narrow = widget?.computeSize?.(200)[1] ?? 0;

		expect(narrow).toBeGreaterThan(wide);
		expect(node.size[1]).toBeGreaterThan(wide);
	});
});
