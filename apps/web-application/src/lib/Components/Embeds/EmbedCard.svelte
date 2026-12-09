<script lang="ts">
import type { EmbedPreset } from "@disflow-team/local-data";
import Copy from "@lucide/svelte/icons/copy";
import MessageSquareCode from "@lucide/svelte/icons/message-square-code";
import SquarePen from "@lucide/svelte/icons/square-pen";
import Trash2 from "@lucide/svelte/icons/trash-2";
import { Button } from "$lib/Components/ui/button";
import {
	DEFAULT_EMBED_COLOR,
	normalizeHexColor,
	placeholderToken,
} from "$lib/embeds/model";
import { embedPlaceholderNames } from "$lib/embeds/template";
import { type EmbedUsage, embedUsageCount } from "$lib/embeds/usage";

let {
	preset,
	href,
	usage,
	duplicating = false,
	onduplicate,
	ondelete,
}: {
	preset: EmbedPreset;
	href: string;
	usage?: EmbedUsage;
	duplicating?: boolean;
	onduplicate: () => void;
	ondelete: () => void;
} = $props();

const color = $derived(normalizeHexColor(preset.color) ?? DEFAULT_EMBED_COLOR);
const placeholders = $derived(embedPlaceholderNames(preset));
const usageCount = $derived(embedUsageCount(usage));

const usageTitle = $derived.by(() => {
	if (!usage) return "Not used by any saved graph.";

	const parts: string[] = [];
	if (usage.main) parts.push("Main file");
	if (usage.events.length > 0)
		parts.push(`Events: ${usage.events.join(", ")}`);
	if (usage.commands.length > 0)
		parts.push(`Commands: /${usage.commands.join(", /")}`);

	return parts.length > 0 ? parts.join("\n") : "Not used by any saved graph.";
});

function relativeTime(timestamp: number) {
	const difference = Date.now() - timestamp;

	if (!Number.isFinite(timestamp) || difference < 0) return "just now";

	const seconds = Math.floor(difference / 1000);
	if (seconds < 60) return "just now";

	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;

	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;

	const days = Math.floor(hours / 24);
	if (days < 30) return `${days}d ago`;

	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
	}).format(new Date(timestamp));
}
</script>

<article
	class="group relative flex flex-col gap-4 overflow-hidden rounded-xl border border-white/5 bg-card/60 p-5 pl-6 transition-colors hover:border-blue-500/30 hover:bg-card"
>
	<span
		class="absolute inset-y-0 left-0 w-1"
		style:background-color={color}
	></span>

	<div class="flex min-w-0 items-start gap-3">
		<div
			class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10"
			style:background-color={color}
		>
			<MessageSquareCode class="size-4 text-white drop-shadow" />
		</div>
		<div class="min-w-0">
			<h2 class="truncate text-sm font-medium">{preset.name}</h2>
			<p
				class="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase"
			>
				Embed preset
			</p>
		</div>
	</div>

	<div class="min-w-0">
		<p class="truncate text-sm font-medium">
			{preset.title?.trim() || "Untitled embed"}
		</p>
		<p class="mt-1 line-clamp-2 min-h-9 text-xs leading-relaxed text-muted-foreground">
			{preset.description?.trim() ||
				(preset.title?.trim()
					? "No description."
					: "Open this embed to give it a title, description and fields.")}
		</p>
	</div>

	<div class="flex flex-wrap items-center gap-1.5">
		<span
			class="rounded border border-white/5 bg-white/3 px-1.5 py-0.5 text-[10px] text-muted-foreground"
		>
			{preset.fields.length} {preset.fields.length === 1 ? "field" : "fields"}
		</span>

		{#each placeholders.slice(0, 3) as name (name)}
			<span
				class="rounded border border-white/5 bg-white/3 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
			>
				{placeholderToken(name)}
			</span>
		{/each}

		{#if placeholders.length > 3}
			<span
				class="rounded border border-white/5 bg-white/3 px-1.5 py-0.5 text-[10px] text-muted-foreground"
			>
				+{placeholders.length - 3}
			</span>
		{:else if placeholders.length === 0}
			<span
				class="rounded border border-white/5 bg-white/3 px-1.5 py-0.5 text-[10px] text-muted-foreground"
			>
				No placeholders
			</span>
		{/if}
	</div>

	<div class="mt-auto flex items-center justify-between border-t border-white/5 pt-3">
		<span class="flex min-w-0 flex-wrap items-center gap-2">
			<span
				class="flex items-center gap-1.5 text-[11px] {usageCount > 0
					? 'text-emerald-400'
					: 'text-muted-foreground'}"
				title={usageTitle}
			>
				<span
					class="size-1.5 rounded-full {usageCount > 0
						? 'bg-emerald-400'
						: 'bg-muted-foreground/40'}"
				></span>
				{usageCount > 0
					? `Used in ${usageCount} ${usageCount === 1 ? "graph" : "graphs"}`
					: "Unused"}
			</span>
			<span class="text-[11px] text-muted-foreground">
				{relativeTime(preset.updatedAt)}
			</span>
		</span>

		<div class="flex items-center gap-1">
			<Button
				variant="ghost"
				{href}
				size="sm"
				class="h-7 gap-1.5 px-2 text-[11px] text-muted-foreground hover:text-foreground"
			>
				<SquarePen class="size-3.5" />
				Edit
			</Button>
			<Button
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground hover:text-foreground"
				aria-label={`Duplicate ${preset.name}`}
				title={`Duplicate ${preset.name}`}
				disabled={duplicating}
				onclick={onduplicate}
			>
				<Copy class="size-4" />
			</Button>
			<Button
				variant="ghost"
				size="icon-sm"
				class="text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
				aria-label={`Delete ${preset.name}`}
				title={`Delete ${preset.name}`}
				onclick={ondelete}
			>
				<Trash2 class="size-4" />
			</Button>
		</div>
	</div>
</article>
