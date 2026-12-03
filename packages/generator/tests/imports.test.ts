import { describe, expect, it } from "vitest";
import {
	type AllImportDeclaration,
	type AllImportDeclarationRaw,
	constructImportId,
	ImportType,
	JavaScriptGenerator,
	OnProgramStartNode,
} from "../src/index";
import { makeGraph, registerNodes, TestImportNode } from "./fixtures";

function singleImport(declaration: AllImportDeclaration): string {
	const generator = new JavaScriptGenerator();
	registerNodes(generator, OnProgramStartNode, TestImportNode);

	const root = new OnProgramStartNode();
	const node = new TestImportNode([declaration]);
	const graph = makeGraph(root, node);
	root.connect(0, node, 0);

	return generator.graphToCode(graph).code;
}

function importChain(...nodes: TestImportNode[]): string {
	const generator = new JavaScriptGenerator();
	registerNodes(generator, OnProgramStartNode, TestImportNode);

	const root = new OnProgramStartNode();
	const graph = makeGraph(root, ...nodes);
	root.connect(0, nodes[0], 0);

	for (let index = 0; index < nodes.length - 1; index++) {
		nodes[index].connect(0, nodes[index + 1], 0);
	}

	return generator.graphToCode(graph).code;
}

describe("imports", () => {
	it("formats a single named import", () => {
		const code = singleImport({
			type: ImportType.Object,
			module: ["Thing"],
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(code).toContain('import {\n\tThing\n} from "pkg";');
	});

	// Regression: named import specifiers must be comma-separated.
	it("separates multiple named imports with commas", () => {
		const code = singleImport({
			type: ImportType.Object,
			module: ["First", "Second"],
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(code).toMatch(/First\s*,[\s\S]*Second/);
	});

	it("formats a default import", () => {
		const code = singleImport({
			type: ImportType.Default,
			module: "Foo",
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(code).toContain('import Foo from "pkg";');
	});

	it("formats a namespace import", () => {
		const code = singleImport({
			type: ImportType.Everything,
			module: "Foo",
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(code).toContain('import * as Foo from "pkg";');
	});

	it("merges named imports from the same package into one statement", () => {
		const code = importChain(
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["A"],
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["B"],
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
		);

		expect(code.split('from "pkg"')).toHaveLength(2);
		expect(code).toContain("\tA");
		expect(code).toContain("\tB");
	});

	it("does not duplicate the same named import across nodes", () => {
		const code = importChain(
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["A"],
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["A"],
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
		);

		expect(code.split("\tA")).toHaveLength(2);
	});

	it("emits separate statements for different packages", () => {
		const code = importChain(
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["A"],
					from: "pkg-a",
					packageVersion: "^1.0.0",
				},
			]),
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["B"],
					from: "pkg-b",
					packageVersion: "^2.0.0",
				},
			]),
		);

		expect(code).toContain('from "pkg-a"');
		expect(code).toContain('from "pkg-b"');
	});

	it("keeps different import types for the same package separate", () => {
		const code = importChain(
			new TestImportNode([
				{
					type: ImportType.Default,
					module: "Foo",
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
			new TestImportNode([
				{
					type: ImportType.Object,
					module: ["Bar"],
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
		);

		expect(code).toContain('import Foo from "pkg";');
		expect(code).toContain('from "pkg"');
		expect(code.split('from "pkg"')).toHaveLength(3);
	});

	it("keeps the first import type when module and package match", () => {
		const code = importChain(
			new TestImportNode([
				{
					type: ImportType.Default,
					module: "Foo",
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
			new TestImportNode([
				{
					type: ImportType.Everything,
					module: "Foo",
					from: "pkg",
					packageVersion: "^1.0.0",
				},
			]),
		);

		expect(code).toContain('import Foo from "pkg";');
		expect(code).not.toContain('import * as Foo from "pkg";');
	});

	it("keeps the first version when module and package match", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const first = new TestImportNode([
			{
				type: ImportType.Default,
				module: "Foo",
				from: "pkg",
				packageVersion: "^1.0.0",
			},
		]);
		const second = new TestImportNode([
			{
				type: ImportType.Default,
				module: "Foo",
				from: "pkg",
				packageVersion: "^2.0.0",
			},
		]);
		const graph = makeGraph(root, first, second);
		root.connect(0, first, 0);
		first.connect(0, second, 0);

		const meta = JSON.parse(generator.graphToCode(graph).meta);

		expect(meta.dependencies.pkg).toBe("^1.0.0");
	});

	it("keeps the first isNode flag when merging named imports", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const root = new OnProgramStartNode();
		const first = new TestImportNode([
			{
				type: ImportType.Object,
				module: ["A"],
				from: "mixed",
				packageVersion: "^1.0.0",
				isFromNodeJS: false,
			},
		]);
		const second = new TestImportNode([
			{
				type: ImportType.Object,
				module: ["B"],
				from: "mixed",
				packageVersion: "^1.0.0",
				isFromNodeJS: true,
			},
		]);
		const graph = makeGraph(root, first, second);
		root.connect(0, first, 0);
		first.connect(0, second, 0);

		const meta = JSON.parse(generator.graphToCode(graph).meta);

		expect(meta.dependencies.mixed).toBe("^1.0.0");
	});

	// Regression: generation must not mutate node import declarations.
	it("does not mutate node import declarations across generations", () => {
		const generator = new JavaScriptGenerator();
		registerNodes(generator, OnProgramStartNode, TestImportNode);

		const first = new TestImportNode([
			{
				type: ImportType.Object,
				module: ["X"],
				from: "same",
				packageVersion: "^1.0.0",
			},
		]);
		const second = new TestImportNode([
			{
				type: ImportType.Object,
				module: ["Y"],
				from: "same",
				packageVersion: "^1.0.0",
			},
		]);
		const firstRoot = new OnProgramStartNode();
		const firstGraph = makeGraph(firstRoot, first, second);
		firstRoot.connect(0, first, 0);
		first.connect(0, second, 0);

		generator.graphToCode(firstGraph);

		const declaration = [...first.imports][0] as AllImportDeclarationRaw;
		expect(declaration.module).toEqual(["X"]);

		const secondRoot = new OnProgramStartNode();
		const secondGraph = makeGraph(secondRoot, first);
		secondRoot.connect(0, first, 0);

		const secondCode = generator.graphToCode(secondGraph).code;
		const secondImportBlock = secondCode.split(
			"END DISFLOW IMPORT STATEMENTS",
		)[0];

		expect(secondImportBlock).not.toContain("Y");
	});

	it("formats import ids for each import type", () => {
		const objectId = constructImportId({
			type: ImportType.Object,
			module: ["Z", "A"],
			from: "pkg",
			packageVersion: "^1.0.0",
		});
		const defaultId = constructImportId({
			type: ImportType.Default,
			module: "Foo",
			from: "pkg",
			packageVersion: "^1.0.0",
		});
		const everythingId = constructImportId({
			type: ImportType.Everything,
			module: "Foo",
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(objectId).toBe("[A|Z]@pkg");
		expect(defaultId).toBe("Foo@pkg");
		expect(everythingId).toBe("Foo@pkg");
	});

	// Regression: constructImportId must not sort the caller's array.
	it("does not sort the caller's module array in place", () => {
		const modules = ["Z", "A"];

		constructImportId({
			type: ImportType.Object,
			module: modules,
			from: "pkg",
			packageVersion: "^1.0.0",
		});

		expect(modules).toEqual(["Z", "A"]);
	});
});
