<script lang="ts">
import {
	type Application,
	createSingleton,
	type EmbedPreset,
	type EmbedPresetInput,
} from "@disflow-team/local-data";
import AlertTriangle from "@lucide/svelte/icons/alert-triangle";
import ArrowLeft from "@lucide/svelte/icons/arrow-left";
import MessageSquareCode from "@lucide/svelte/icons/message-square-code";
import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
import Save from "@lucide/svelte/icons/save";
import { onMount } from "svelte";
import { beforeNavigate, goto } from "$app/navigation";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import EmptyState from "$lib/Components/Dashboard/EmptyState.svelte";
import EmbedForm from "$lib/Components/Embeds/EmbedForm.svelte";
import EmbedPreview from "$lib/Components/Embeds/EmbedPreview.svelte";
import { Button } from "$lib/Components/ui/button";
import Input from "$lib/Components/ui/input/input.svelte";
import {
	cleanEmbedDraft,
	embedDraftFrom,
	placeholderToken,
	validateEmbedPreset,
} from "$lib/embeds/model";
import { embedPlaceholderNames } from "$lib/embeds/template";

const EMBEDS_ROUTE = "/[id]/editor/bot/embed";
const EDITOR_ROUTE = "/[id]/editor/bot/embed/[preset]";

function safeDecode(value: string | undefined) {
	if (!value) return "";

	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

const id = $derived(page.params.id ?? "");
const presetName = $derived(safeDecode(page.params.preset));

let app = $state<Application | null>(null);
let preset = $state<EmbedPreset | null>(null);
let draft = $state<EmbedPresetInput | null>(null);
let savedDraft = $state<EmbedPresetInput | null>(null);
let allNames = $state<string[]>([]);
let samples = $state<Record<string, string>>({});
let savedSnapshot = $state("");
let originalName = $state("");
let loading = $state(true);
let loadError = $state<string | null>(null);
let errorMessage = $state<string | null>(null);
let statusMessage = $state<string | null>(null);
let saving = $state(false);
let savedAt = $state<Date | null>(null);

const placeholders = $derived(draft ? embedPlaceholderNames(draft) : []);

const previewSamples = $derived(
	Object.fromEntries(
		placeholders.map((name) => [name, samples[name] ?? name]),
	),
);

const issues = $derived(
	draft ? validateEmbedPreset(draft, allNames, originalName) : [],
);

const dirty = $derived(
	Boolean(draft) && JSON.stringify(draft) !== savedSnapshot,
);

const canSave = $derived(dirty && issues.length === 0 && !saving);

const statusText = $derived.by(() => {
	if (saving) return "Saving…";
	if (dirty) return "Unsaved changes";
	if (savedAt)
		return `Saved ${savedAt.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		})}`;

	return "Saved";
});

onMount(() => {
	void load();

	const onBeforeUnload = (event: BeforeUnloadEvent) => {
		if (!dirty) return;

		event.preventDefault();
		event.returnValue = "";
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (
			(event.ctrlKey || event.metaKey) &&
			event.key.toLowerCase() === "s"
		) {
			event.preventDefault();

			if (canSave) void save();
		}
	};

	window.addEventListener("beforeunload", onBeforeUnload);
	window.addEventListener("keydown", onKeyDown);

	return () => {
		window.removeEventListener("beforeunload", onBeforeUnload);
		window.removeEventListener("keydown", onKeyDown);
	};
});

beforeNavigate(({ cancel }) => {
	if (!dirty) return;

	const leave = window.confirm(
		"You have unsaved changes. Leave this embed without saving?",
	);

	if (!leave) cancel();
});

async function load() {
	loading = true;
	loadError = null;

	try {
		if (!id) return;

		const found = await createSingleton().appManager.get(id);
		app = found ?? null;

		if (!found) return;

		const presets = await found.bulkGetEmbeds();
		allNames = presets.map((entry) => entry.name);
		preset = presets.find((entry) => entry.name === presetName) ?? null;

		if (!preset) return;

		originalName = preset.name;
		draft = embedDraftFrom(preset);
		savedDraft = cleanEmbedDraft(draft);
		savedSnapshot = JSON.stringify(draft);
	} catch (cause) {
		loadError =
			cause instanceof Error
				? cause.message
				: "Something went wrong while loading this embed.";
	} finally {
		loading = false;
	}
}

function discardChanges() {
	if (!savedDraft) return;

	draft = cleanEmbedDraft(savedDraft);
	errorMessage = null;
	statusMessage = null;
}

async function save() {
	if (!app || !preset || !draft || !canSave) return;

	saving = true;
	errorMessage = null;
	statusMessage = null;

	try {
		const updated = await app.updateEmbed(
			preset.id,
			cleanEmbedDraft(draft),
		);
		const nameChanged = updated.name !== preset.name;

		allNames = allNames.map((name) =>
			name === originalName ? updated.name : name,
		);
		preset = updated;
		originalName = updated.name;
		draft = embedDraftFrom(updated);
		savedDraft = cleanEmbedDraft(draft);
		savedSnapshot = JSON.stringify(draft);
		savedAt = new Date();
		statusMessage = "Embed saved.";

		if (nameChanged) {
			await goto(
				resolve(EDITOR_ROUTE, { id, preset: updated.name }),
				{ replaceState: true, noScroll: true },
			);
		}
	} catch (cause) {
		errorMessage =
			cause instanceof Error
				? cause.message
				: "Something went wrong while saving this embed.";
	} finally {
		saving = false;
	}
}
</script>

<svelte:head>
	<title>{draft?.name || preset?.name || "Embed"} · {app?.name ?? "Bot"}</title>
</svelte:head>

<div class="flex h-full min-h-0 flex-col">
	<div
		class="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 bg-card/40 px-4 py-3"
	>
		<div class="flex min-w-0 items-center gap-3">
			<Button
				variant="ghost"
				size="sm"
				href={resolve(EMBEDS_ROUTE, { id })}
			>
				<ArrowLeft class="size-4" />
				Embeds
			</Button>
			<div class="min-w-0">
				<p class="truncate text-sm font-medium">
					{draft?.name || preset?.name || "Embed"}
				</p>
				<p
					class="truncate text-xs {dirty
						? 'text-amber-300'
						: 'text-muted-foreground'}"
				>
					{statusText}
				</p>
			</div>
		</div>

		<div class="flex shrink-0 items-center gap-2">
			{#if dirty}
				<Button variant="ghost" size="sm" onclick={discardChanges}>
					<RotateCcw class="size-3.5" />
					Discard
				</Button>
			{/if}
			<Button
				class="h-9 gap-2 bg-blue-600 px-4 text-white shadow-lg shadow-blue-950/40 hover:bg-blue-500"
				disabled={!canSave}
				onclick={save}
			>
				<Save class="size-4" />
				{saving ? "Saving…" : "Save embed"}
			</Button>
		</div>
	</div>

	{#if loading}
		<div class="flex flex-1 items-center justify-center text-sm text-muted-foreground">
			Loading embed…
		</div>
	{:else if loadError}
		<div class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
			<p class="text-sm text-red-300">{loadError}</p>
			<Button variant="outline" href={resolve(EMBEDS_ROUTE, { id })}>
				Back to embeds
			</Button>
		</div>
	{:else if !app}
		<div class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
			<p class="text-sm text-muted-foreground">
				This application does not exist in the local workspace.
			</p>
			<Button variant="outline" href={resolve(EMBEDS_ROUTE, { id })}>
				Back to embeds
			</Button>
		</div>
	{:else if !preset || !draft}
		<div class="flex flex-1 items-center justify-center p-6">
			<EmptyState
				icon={MessageSquareCode}
				title="Embed not found"
				description="This embed does not exist in the workspace. It may have been renamed or deleted."
			>
				<Button variant="outline" href={resolve(EMBEDS_ROUTE, { id })}>
					Back to embeds
				</Button>
			</EmptyState>
		</div>
	{:else}
		<div class="min-h-0 flex-1 overflow-y-auto">
			<div
				class="mx-auto grid w-full max-w-7xl gap-6 p-4 sm:p-6 lg:p-8 xl:grid-cols-[minmax(0,1fr)_400px]"
			>
				<div class="flex min-w-0 flex-col gap-4">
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

					{#if dirty && issues.length > 0}
						<div
							class="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-200/80"
						>
							<span class="font-medium text-amber-200">
								Fix {issues.length}
								{issues.length === 1 ? "issue" : "issues"} before saving.
							</span>
							<p class="mt-1 text-xs">
								The highlighted fields below need attention.
							</p>
						</div>
					{/if}

					<EmbedForm bind:preset={draft} {issues} />
				</div>

				<aside class="flex min-w-0 flex-col gap-4 self-start xl:sticky xl:top-4">
					<div class="rounded-xl border border-white/5 bg-card/40 p-4">
						<div class="flex items-center justify-between gap-2">
							<h2 class="text-sm font-medium">Preview</h2>
							<span class="text-[11px] text-muted-foreground">
								{app.name}
							</span>
						</div>

						{#if placeholders.length > 0}
							<div class="mt-3 space-y-2">
								<p
									class="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase"
								>
									Sample values
								</p>
								{#each placeholders as name (name)}
									<label
										class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-2"
									>
										<span
											class="truncate font-mono text-[10px] text-muted-foreground"
											title={placeholderToken(name)}
										>
											{placeholderToken(name)}
										</span>
										<Input
											value={samples[name] ?? ""}
											placeholder={name}
											class="h-8 font-mono text-xs"
											oninput={(event) => {
												samples[name] = (
													event.currentTarget as HTMLInputElement
												).value;
											}}
										/>
									</label>
								{/each}
								<p class="text-[10px] leading-relaxed text-muted-foreground">
									Preview only. Connect graph inputs to substitute real values
									at runtime.
								</p>
							</div>
						{/if}
					</div>

					<EmbedPreview
						{preset}
						botName={app.name}
						botAvatar={app.schema.avatar}
						samples={previewSamples}
					/>
				</aside>
			</div>
		</div>
	{/if}
</div>
