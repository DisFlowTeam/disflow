<script lang="ts">
import { type Application, createSingleton } from "@disflow-team/local-data";
import Eye from "@lucide/svelte/icons/eye";
import FileText from "@lucide/svelte/icons/file-text";
import Pencil from "@lucide/svelte/icons/pencil";
import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
import Save from "@lucide/svelte/icons/save";
import { onMount } from "svelte";
import SvelteMarkdown from "svelte-markdown";
import { page } from "$app/state";
import BotPageHeader from "$lib/Components/Dashboard/BotPageHeader.svelte";
import EmptyState from "$lib/Components/Dashboard/EmptyState.svelte";
import { Button } from "$lib/Components/ui/button";
import Textarea from "$lib/Components/ui/textarea/textarea.svelte";
import { DEFAULT_README, resolveReadme } from "$lib/Constants/Readme";

const id = $derived(page.params.id ?? "");

let app = $state<Application | null>(null);
let loading = $state(true);
let errorMessage = $state<string | null>(null);
let statusMessage = $state<string | null>(null);
let content = $state("");
let savedContent = $state("");
let usingDefault = $state(true);
let saving = $state(false);
let lastModifiedText = $state("—");

const dirty = $derived(content !== savedContent);
const preview = $derived(resolveReadme(content));
const characterCount = $derived(content.length);
const lineCount = $derived(
	content.length === 0 ? 0 : content.split(/\r\n|\r|\n/).length,
);

const meta = $derived([
	`${lineCount} ${lineCount === 1 ? "line" : "lines"}`,
	`${characterCount} ${characterCount === 1 ? "character" : "characters"}`,
	usingDefault ? "Default template" : "Custom README",
	dirty ? "Unsaved changes" : "Saved",
]);

onMount(() => {
	void load();
});

function formatDate(date: Date) {
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(date);
}

async function load() {
	loading = true;
	errorMessage = null;
	statusMessage = null;

	try {
		if (!id) {
			app = null;
			content = "";
			savedContent = "";
			return;
		}

		const found = await createSingleton().appManager.get(id);
		app = found ?? null;

		if (!found) {
			content = "";
			savedContent = "";
			return;
		}

		const stored = await found.getReadme();
		const resolved = resolveReadme(stored);

		content = resolved;
		savedContent = resolved;
		usingDefault = !stored;
		lastModifiedText = formatDate(found.schema.lastModified);
	} catch (cause) {
		errorMessage =
			cause instanceof Error ? cause.message : "Unable to load the README.";
	} finally {
		loading = false;
	}
}

async function save() {
	if (!app || saving) return;

	saving = true;
	errorMessage = null;
	statusMessage = null;

	const next = content.trim().length > 0 ? content : "";

	try {
		await app.updateReadme(next);

		content = resolveReadme(next);
		savedContent = content;
		usingDefault = next === "";
		lastModifiedText = formatDate(app.schema.lastModified);
		statusMessage = next
			? "README saved."
			: "Custom README cleared. The default template will be exported.";
	} catch (cause) {
		errorMessage =
			cause instanceof Error ? cause.message : "Unable to save the README.";
	} finally {
		saving = false;
	}
}

function loadDefault() {
	content = DEFAULT_README;
	statusMessage = null;
}
</script>

<svelte:head>
	<title>{app?.name ?? "Bot"} · README</title>
</svelte:head>

<div class="min-h-full pb-16">
	<div
		class="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8"
	>
		<BotPageHeader
			botName={app?.name ?? "Loading application"}
			avatar={app?.schema.avatar}
			title="README"
			description="Write the README.md that ships with your exported bot. Leave it empty to use the default template."
			{meta}
		>
			<Button
				variant="outline"
				onclick={loadDefault}
				disabled={loading || saving || !app}
			>
				<RotateCcw class="size-4" />
				Load default
			</Button>
			<Button
				class="h-10 gap-2 bg-blue-600 px-4 text-white shadow-lg shadow-blue-950/40 hover:bg-blue-500"
				onclick={save}
				disabled={!app || loading || saving || !dirty}
			>
				<Save class="size-4" />
				{saving ? "Saving…" : "Save README"}
			</Button>
		</BotPageHeader>

		{#if errorMessage}
			<div
				class="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
			>
				{errorMessage}
			</div>
		{/if}

		{#if statusMessage}
			<div
				class="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
			>
				{statusMessage}
			</div>
		{/if}

		{#if loading}
			<div class="grid gap-4 xl:grid-cols-2">
				{#each [0, 1] as item (item)}
					<div
						class="h-[30rem] animate-pulse rounded-xl border border-white/5 bg-white/[0.03]"
					></div>
				{/each}
			</div>
		{:else if !app}
			<EmptyState
				icon={FileText}
				title="Application not found"
				description="This application does not exist in the local workspace. It may have been deleted."
			/>
		{:else}
			<div class="grid gap-4 xl:grid-cols-2">
				<section class="overflow-hidden rounded-xl border border-white/5 bg-card/40">
					<header
						class="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3"
					>
						<span class="flex items-center gap-2 text-sm font-medium">
							<Pencil class="size-4 text-blue-400" />
							Markdown
						</span>
						<span class="text-[11px] text-muted-foreground">
							README.md
						</span>
					</header>
					<Textarea
						bind:value={content}
						oninput={() => (statusMessage = null)}
						spellcheck={false}
						aria-label="README Markdown"
						placeholder="# My Discord bot"
						class="min-h-[30rem] resize-y rounded-none border-0 bg-transparent font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
					/>
				</section>

				<section class="overflow-hidden rounded-xl border border-white/5 bg-card/40">
					<header
						class="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3"
					>
						<span class="flex items-center gap-2 text-sm font-medium">
							<Eye class="size-4 text-emerald-400" />
							Preview
						</span>
						<span class="text-[11px] text-muted-foreground">
							Live
						</span>
					</header>
					<div
						class="markdown-body max-h-[75vh] min-h-[30rem] overflow-y-auto p-5"
					>
						<SvelteMarkdown source={preview} />
					</div>
				</section>
			</div>

			<div
				class="flex flex-col gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
			>
				<p>
					The exported <code class="font-mono text-foreground">README.md</code>
					uses this content. If it is empty, DisFlow falls back to the default
					template.
				</p>
				<p>Last modified {lastModifiedText}</p>
			</div>
		{/if}
	</div>
</div>

<style>
	.markdown-body {
		color: var(--foreground);
		font-size: 0.875rem;
		line-height: 1.7;
		overflow-wrap: anywhere;
	}

	.markdown-body :global(h1),
	.markdown-body :global(h2),
	.markdown-body :global(h3),
	.markdown-body :global(h4) {
		color: var(--foreground);
		font-weight: 600;
		line-height: 1.3;
		margin: 1.5rem 0 0.75rem;
	}

	.markdown-body :global(h1) {
		font-size: 1.75rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.5rem;
	}

	.markdown-body :global(h2) {
		font-size: 1.35rem;
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.4rem;
	}

	.markdown-body :global(h3) {
		font-size: 1.125rem;
	}

	.markdown-body :global(h4) {
		font-size: 1rem;
	}

	.markdown-body :global(h1:first-child),
	.markdown-body :global(h2:first-child),
	.markdown-body :global(h3:first-child),
	.markdown-body :global(h4:first-child) {
		margin-top: 0;
	}

	.markdown-body :global(p) {
		margin: 0.75rem 0;
	}

	.markdown-body :global(a) {
		color: #60a5fa;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.markdown-body :global(strong) {
		color: var(--foreground);
		font-weight: 600;
	}

	.markdown-body :global(ul),
	.markdown-body :global(ol) {
		margin: 0.75rem 0;
		padding-left: 1.5rem;
	}

	.markdown-body :global(ul) {
		list-style: disc;
	}

	.markdown-body :global(ol) {
		list-style: decimal;
	}

	.markdown-body :global(li) {
		margin: 0.25rem 0;
	}

	.markdown-body :global(li > p) {
		margin: 0.25rem 0;
	}

	.markdown-body :global(blockquote) {
		border-left: 3px solid #3b82f6;
		color: var(--muted-foreground);
		margin: 1rem 0;
		padding: 0.25rem 0 0.25rem 1rem;
	}

	.markdown-body :global(hr) {
		border: 0;
		border-top: 1px solid var(--border);
		margin: 1.5rem 0;
	}

	.markdown-body :global(code) {
		background: var(--muted);
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		font-family: ui-monospace, monospace;
		font-size: 0.85em;
		padding: 0.1rem 0.3rem;
	}

	.markdown-body :global(pre) {
		background: var(--muted);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		margin: 1rem 0;
		overflow-x: auto;
		padding: 1rem;
	}

	.markdown-body :global(pre code) {
		background: transparent;
		border: 0;
		padding: 0;
	}

	.markdown-body :global(table) {
		border-collapse: collapse;
		font-size: 0.8125rem;
		margin: 1rem 0;
		width: 100%;
	}

	.markdown-body :global(th),
	.markdown-body :global(td) {
		border: 1px solid var(--border);
		padding: 0.5rem 0.75rem;
		text-align: left;
	}

	.markdown-body :global(th) {
		background: var(--muted);
		font-weight: 600;
	}

	.markdown-body :global(img) {
		border-radius: 0.5rem;
		max-width: 100%;
	}
</style>
