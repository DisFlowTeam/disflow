<script lang="ts">
import {
	type Application,
	createSingleton,
	type EmbedPreset,
} from "@disflow-team/local-data";
import AlertTriangle from "@lucide/svelte/icons/alert-triangle";
import MessageSquareCode from "@lucide/svelte/icons/message-square-code";
import Plus from "@lucide/svelte/icons/plus";
import Search from "@lucide/svelte/icons/search";
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import EmptyState from "$lib/Components/Dashboard/EmptyState.svelte";
import PageHeader from "$lib/Components/Dashboard/PageHeader.svelte";
import EmbedCard from "$lib/Components/Embeds/EmbedCard.svelte";
import { Button } from "$lib/Components/ui/button";
import * as Dialog from "$lib/Components/ui/dialog";
import Input from "$lib/Components/ui/input/input.svelte";
import Label from "$lib/Components/ui/label/label.svelte";
import {
	createEmptyEmbedPreset,
	placeholderToken,
	presetNameError,
	uniquePresetCopyName,
} from "$lib/embeds/model";
import { embedPlaceholderNames } from "$lib/embeds/template";
import {
	collectEmbedUsage,
	type EmbedUsageMap,
	embedUsageCount,
} from "$lib/embeds/usage";

type SortMode = "recent" | "name";

const id = $derived(page.params.id ?? "");

let app = $state<Application | null>(null);
let presets = $state<EmbedPreset[]>([]);
let usage = $state<EmbedUsageMap>(new Map());
let loading = $state(true);
let search = $state("");
let sort = $state<SortMode>("recent");
let errorMessage = $state<string | null>(null);
let statusMessage = $state<string | null>(null);
let duplicatingId = $state<string | null>(null);

let createOpen = $state(false);
let name = $state("");
let formError = $state<string | null>(null);
let creating = $state(false);

let deleteOpen = $state(false);
let selectedPreset = $state<EmbedPreset | null>(null);
let deleteError = $state<string | null>(null);
let deleting = $state(false);

const names = $derived(presets.map((preset) => preset.name));
const placeholderCount = $derived(
	new Set(presets.flatMap((preset) => embedPlaceholderNames(preset))).size,
);

const filteredPresets = $derived.by(() => {
	const query = search.trim().toLowerCase();

	const visible = query
		? presets.filter((preset) => {
				const haystack = [
					preset.name,
					preset.title ?? "",
					preset.description ?? "",
					...embedPlaceholderNames(preset),
				]
					.join(" ")
					.toLowerCase();

				return haystack.includes(query);
			})
		: presets;

	return [...visible].sort(
		sort === "name"
			? (left, right) => left.name.localeCompare(right.name)
			: (left, right) => right.updatedAt - left.updatedAt,
	);
});

const nameError = $derived(presetNameError(name, names));
const canCreate = $derived(nameError === null && !creating);

const selectedUsage = $derived(
	selectedPreset ? usage.get(selectedPreset.id) : undefined,
);

const selectedUsageParts = $derived.by(() => {
	if (!selectedUsage) return [];

	const parts: string[] = [];

	if (selectedUsage.main) parts.push("Main file");
	if (selectedUsage.events.length > 0)
		parts.push(`Events: ${selectedUsage.events.join(", ")}`);
	if (selectedUsage.commands.length > 0)
		parts.push(`Commands: /${selectedUsage.commands.join(", /")}`);

	return parts;
});

onMount(() => {
	void load();
});

async function load(showLoading = true) {
	if (showLoading) loading = true;
	errorMessage = null;

	try {
		if (!id) {
			app = null;
			presets = [];
			usage = new Map();
			return;
		}

		const found = await createSingleton().appManager.get(id);
		app = found ?? null;
		presets = found ? await found.bulkGetEmbeds() : [];
		usage = found ? await collectEmbedUsage(found) : new Map();
	} catch (cause) {
		errorMessage =
			cause instanceof Error
				? cause.message
				: "Something went wrong while loading embeds.";
	} finally {
		if (showLoading) loading = false;
	}
}

function openCreate() {
	name = "";
	formError = null;
	createOpen = true;
}

function resetCreate() {
	name = "";
	formError = null;
}

async function submitCreate() {
	if (!app) return;

	const error = presetNameError(name, names);

	if (error) {
		formError = error;
		return;
	}

	creating = true;
	formError = null;

	try {
		const preset = await app.createEmbed(createEmptyEmbedPreset(name));
		createOpen = false;
		await goto(
			resolve("/[id]/editor/bot/embed/[preset]", {
				id,
				preset: preset.name,
			}),
		);
	} catch (cause) {
		formError =
			cause instanceof Error
				? cause.message
				: "Something went wrong while creating the embed.";
	} finally {
		creating = false;
	}
}

async function duplicatePreset(preset: EmbedPreset) {
	if (!app || duplicatingId) return;

	duplicatingId = preset.id;
	errorMessage = null;
	statusMessage = null;

	const { id: _id, updatedAt: _updatedAt, ...input } = preset;

	try {
		const copyName = uniquePresetCopyName(preset.name, names);
		await app.createEmbed({ ...input, name: copyName });
		statusMessage = `Duplicated "${preset.name}" as "${copyName}".`;
		await load(false);
	} catch (cause) {
		errorMessage =
			cause instanceof Error
				? cause.message
				: "Something went wrong while duplicating the embed.";
	} finally {
		duplicatingId = null;
	}
}

function requestDelete(preset: EmbedPreset) {
	selectedPreset = preset;
	deleteError = null;
	deleteOpen = true;
}

async function confirmDelete() {
	if (!app || !selectedPreset) return;

	deleting = true;
	deleteError = null;

	try {
		await app.deleteEmbed(selectedPreset.id);
		deleteOpen = false;
		selectedPreset = null;
		statusMessage = null;
		await load(false);
	} catch (cause) {
		deleteError =
			cause instanceof Error
				? cause.message
				: "Something went wrong while deleting the embed.";
	} finally {
		deleting = false;
	}
}
</script>

<svelte:head>
	<title>{app?.name ?? "Bot"} · Embed Maker</title>
</svelte:head>

<div class="min-h-full pb-16">
	<div class="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
		<PageHeader
			title="Embed Maker"
			description="Design reusable Discord embeds once, then drop them into any graph as a generated node."
			meta={loading
				? []
				: [
						`${presets.length} ${presets.length === 1 ? "embed" : "embeds"}`,
						`${placeholderCount} ${placeholderCount === 1 ? "placeholder" : "placeholders"}`,
						"Stored locally",
					]}
		>
			<Button
				class="h-10 gap-2 bg-blue-600 px-4 text-white shadow-lg shadow-blue-950/40 hover:bg-blue-500"
				onclick={openCreate}
				disabled={!app || loading}
			>
				<Plus class="size-4" />
				New embed
			</Button>
		</PageHeader>

		{#if errorMessage}
			<div
				class="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
			>
				<AlertTriangle class="mt-0.5 size-4 shrink-0" />
				<span>{errorMessage}</span>
			</div>
		{/if}

		{#if statusMessage}
			<div
				class="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
			>
				{statusMessage}
			</div>
		{/if}

		<div
			class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
		>
			<div class="relative w-full sm:max-w-xs">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					bind:value={search}
					placeholder="Search embeds"
					class="h-10 pl-9"
				/>
			</div>
			<div class="flex items-center gap-3">
				<label
					class="flex items-center gap-2 text-xs text-muted-foreground"
					for="embed-sort"
				>
					Sort
					<select
						id="embed-sort"
						bind:value={sort}
						class="h-9 rounded-lg border border-white/10 bg-white/3 px-2 text-xs text-foreground outline-none focus:border-blue-500/40"
					>
						<option value="recent">Recently edited</option>
						<option value="name">Name</option>
					</select>
				</label>
				<p class="text-xs text-muted-foreground">
					Showing <span class="font-medium text-foreground"
						>{filteredPresets.length}</span
					> of {presets.length}
				</p>
			</div>
		</div>

		{#if loading}
			<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
				{#each [0, 1, 2, 3, 4, 5] as item (item)}
					<div
						class="h-56 animate-pulse rounded-xl border border-white/5 bg-white/3"
					></div>
				{/each}
			</div>
		{:else if !app}
			<EmptyState
				icon={MessageSquareCode}
				title="Application not found"
				description="This application does not exist in the local workspace. It may have been deleted."
			/>
		{:else if presets.length === 0}
			<EmptyState
				icon={MessageSquareCode}
				title="No embeds yet"
				description="Design your first embed, add dynamic placeholders for values, and use it as a node in any graph."
			>
				<Button
					class="gap-2 bg-blue-600 text-white hover:bg-blue-500"
					onclick={openCreate}
				>
					<Plus class="size-4" />
					Create your first embed
				</Button>
			</EmptyState>
		{:else if filteredPresets.length === 0}
			<EmptyState
				icon={Search}
				title="No matching embeds"
				description="Try a different name, title or placeholder, or clear the search to see every embed."
			>
				<Button variant="outline" onclick={() => (search = "")}>
					Clear search
				</Button>
			</EmptyState>
		{:else}
			<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
				{#each filteredPresets as preset (preset.id)}
					<EmbedCard
						{preset}
						usage={usage.get(preset.id)}
						href={resolve("/[id]/editor/bot/embed/[preset]", {
							id,
							preset: preset.name,
						})}
						duplicating={duplicatingId === preset.id}
						onduplicate={() => void duplicatePreset(preset)}
						ondelete={() => requestDelete(preset)}
					/>
				{/each}
			</div>
		{/if}

		<div
			class="rounded-xl border border-white/5 bg-white/2 px-4 py-3 text-xs leading-relaxed text-muted-foreground"
		>
			<span class="font-medium text-foreground">How embeds work.</span>
			Every saved embed appears in the editor under the
			<code class="rounded bg-white/5 px-1 py-0.5 font-mono text-[11px]"
				>Embed Presets</code
			> category. Placeholders such as
			<code class="rounded bg-white/5 px-1 py-0.5 font-mono text-[11px]"
				>{placeholderToken("user")}</code
			> become inputs on that node.
		</div>
	</div>
</div>

<Dialog.Root
	bind:open={createOpen}
	onOpenChange={(open) => {
		if (!open) resetCreate();
	}}
>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title class="text-lg">Create an embed</Dialog.Title>
			<Dialog.Description>
				Name the embed now; you can design its content and placeholders in the
				editor. Names must be unique within this application.
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-4">
			<div class="space-y-2">
				<Label for="embed-name">Embed name</Label>
				<Input
					id="embed-name"
					bind:value={name}
					placeholder="Welcome message"
					autocomplete="off"
					maxlength={64}
				/>
				<p class="text-xs text-muted-foreground">
					1-64 characters. Letters, numbers, spaces, underscores and hyphens.
				</p>
				{#if name.trim().length > 0 && nameError}
					<p class="text-xs text-red-400">{nameError}</p>
				{/if}
			</div>

			{#if formError}
				<p
					class="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
				>
					{formError}
				</p>
			{/if}
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (createOpen = false)}>
				Cancel
			</Button>
			<Button
				class="bg-blue-600 text-white hover:bg-blue-500"
				disabled={!canCreate}
				onclick={submitCreate}
			>
				{creating ? "Creating…" : "Create embed"}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root
	bind:open={deleteOpen}
	onOpenChange={(open) => {
		if (!open) {
			selectedPreset = null;
			deleteError = null;
		}
	}}
>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-lg">Delete embed</Dialog.Title>
			<Dialog.Description>
				{selectedPreset
					? `This will permanently remove "${selectedPreset.name}" from this workspace.`
					: "This embed will be permanently removed."}
			</Dialog.Description>
		</Dialog.Header>

		{#if selectedPreset && selectedUsage && embedUsageCount(selectedUsage) > 0}
			<div
				class="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/3 px-3 py-2.5 text-xs leading-relaxed text-amber-200/80"
			>
				<AlertTriangle class="mt-0.5 size-4 shrink-0" />
				<div>
					<p class="font-medium text-amber-200">
						This embed is still used by saved graphs.
					</p>
					<ul class="mt-1 list-inside list-disc">
						{#each selectedUsageParts as part (part)}
							<li>{part}</li>
						{/each}
					</ul>
					<p class="mt-1">
						Deleting it will make those graphs fail to export until the nodes are
						removed.
					</p>
				</div>
			</div>
		{/if}

		{#if deleteError}
			<p
				class="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
			>
				{deleteError}
			</p>
		{/if}

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (deleteOpen = false)}>
				Keep embed
			</Button>
			<Button
				variant="destructive"
				disabled={deleting}
				onclick={confirmDelete}
			>
				{deleting ? "Deleting…" : "Delete embed"}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
