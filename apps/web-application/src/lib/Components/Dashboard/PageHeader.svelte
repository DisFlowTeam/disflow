<script lang="ts">
import type { Snippet } from "svelte";

let {
	title,
	description,
	meta = [],
	children,
}: {
	title: string;
	description: string;
	meta?: string[];
	children?: Snippet;
} = $props();
</script>

<header
	class="flex flex-col gap-4 border-b border-white/5 pb-6 sm:flex-row sm:items-start sm:justify-between"
>
	<div class="min-w-0">
		<h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
		<p class="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
			{description}
		</p>
		{#if meta.length > 0}
			<div class="mt-3 flex flex-wrap gap-2">
				{#each meta as item (item)}
					<span
						class="rounded-md border border-white/5 bg-white/3 px-2 py-1 text-[11px] font-medium text-muted-foreground"
					>
						{item}
					</span>
				{/each}
			</div>
		{/if}
	</div>
	{#if children}
		<div class="flex shrink-0 flex-wrap items-center gap-2">
			{@render children()}
		</div>
	{/if}
</header>
