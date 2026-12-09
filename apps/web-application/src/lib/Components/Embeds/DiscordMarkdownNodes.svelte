<script lang="ts">
import { formatDiscordTimestamp } from "$lib/embeds/format";
import Self from "./DiscordMarkdownNodes.svelte";

type MarkdownNode = { type: string; [key: string]: unknown };

let { nodes }: { nodes: MarkdownNode[] } = $props();

const GUILD_NAVIGATION: Record<string, string> = {
	customize: "Customize",
	browse: "Browse Channels",
};

function children(value: unknown): MarkdownNode[] {
	return Array.isArray(value) ? (value as MarkdownNode[]) : [];
}

function text(value: unknown): string {
	return typeof value === "string" ? value : "";
}

function safeHref(value: unknown): string | null {
	if (typeof value !== "string") return null;

	const trimmed = value.trim();

	return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function emojiSource(id: unknown, animated: unknown): string | null {
	const emojiId = text(id);

	if (!emojiId) return null;

	return `https://cdn.discordapp.com/emojis/${emojiId}.${
		animated === true ? "gif" : "png"
	}?size=32&quality=lossless`;
}
</script>

{#each nodes as node, index (index)}
	{@const content = node.content}
	{#if node.type === "text" || node.type === "emoticon" || node.type === "escape"}
		{text(content)}
	{:else if node.type === "twemoji"}
		{text(node.name)}
	{:else if node.type === "inlineCode"}
		<code class="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.9em]"
			>{text(content)}</code
		>
	{:else if node.type === "codeBlock"}
		<pre
			class="my-1 overflow-x-auto rounded-lg bg-black/40 p-3 font-mono text-xs leading-relaxed"><code>{text(content)}</code></pre>
	{:else if node.type === "br" || node.type === "newline"}
		<br />
	{:else if node.type === "strong"}
		<strong class="font-semibold"><Self nodes={children(content)} /></strong>
	{:else if node.type === "em"}
		<em><Self nodes={children(content)} /></em>
	{:else if node.type === "underline"}
		<u><Self nodes={children(content)} /></u>
	{:else if node.type === "strikethrough"}
		<s><Self nodes={children(content)} /></s>
	{:else if node.type === "spoiler"}
		<span
			class="cursor-pointer rounded bg-black/70 text-transparent transition-colors hover:bg-black/30 hover:text-inherit"
			title="Spoiler"
		>
			<Self nodes={children(content)} />
		</span>
	{:else if node.type === "blockQuote"}
		<blockquote
			class="my-1 border-l-2 border-white/30 pl-3 text-muted-foreground"
		>
			<Self nodes={children(content)} />
		</blockquote>
	{:else if node.type === "heading"}
		<span
			class="block {node.level === 1
				? 'text-base font-semibold'
				: node.level === 2
					? 'text-sm font-semibold'
					: 'text-sm font-medium'}"
		>
			<Self nodes={children(content)} />
		</span>
	{:else if node.type === "subtext"}
		<span class="block text-xs text-muted-foreground">
			<Self nodes={children(content)} />
		</span>
	{:else if node.type === "link" || node.type === "url" || node.type === "autolink"}
		{#if safeHref(node.target)}
			<a
				href={safeHref(node.target)}
				target="_blank"
				rel="noreferrer noopener"
				class="text-[#00A8FC] hover:underline"
			>
				<Self nodes={children(content)} />
			</a>
		{:else}
			<Self nodes={children(content)} />
		{/if}
	{:else if node.type === "user"}
		<span
			class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			title={text(node.id)}>@user</span
		>
	{:else if node.type === "channel"}
		<span
			class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			title={text(node.id)}>#channel</span
		>
	{:else if node.type === "role"}
		<span
			class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			title={text(node.id)}>@role</span
		>
	{:else if node.type === "everyone" || node.type === "here"}
		<span class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			>@{node.type}</span
		>
	{:else if node.type === "emoji"}
		{#if emojiSource(node.id, node.animated)}
			<img
				src={emojiSource(node.id, node.animated)}
				alt={`:${text(node.name)}:`}
				title={`:${text(node.name)}:`}
				class="inline size-5 align-text-bottom"
				loading="lazy"
			/>
		{:else}
			:{text(node.name)}:
		{/if}
	{:else if node.type === "timestamp"}
		<span class="rounded bg-white/5 px-1 py-0.5 text-[0.9em]">
			{formatDiscordTimestamp(text(node.timestamp), text(node.format) || "f")}
		</span>
	{:else if node.type === "slashCommand"}
		<span class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			>/{text(node.fullName) || text(node.name)}</span
		>
	{:else if node.type === "guildNavigation"}
		<span class="rounded bg-[#5865F2]/30 px-1 py-0.5 text-[#C9CDFB]"
			>{GUILD_NAVIGATION[text(node.id)] ?? text(node.id)}</span
		>
	{:else if Array.isArray(content)}
		<Self nodes={children(content)} />
	{:else if typeof content === "string"}
		{content}
	{/if}
{/each}
