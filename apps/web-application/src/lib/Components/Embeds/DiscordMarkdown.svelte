<script lang="ts">
import { parse } from "discord-markdown-parser";
import DiscordMarkdownNodes from "./DiscordMarkdownNodes.svelte";

let {
	source = "",
	class: className = "",
}: {
	source?: string;
	class?: string;
} = $props();

const nodes = $derived.by(() => {
	try {
		return parse(source, "extended");
	} catch {
		return [{ type: "text", content: source }];
	}
});
</script>

<div class={className}>
	<DiscordMarkdownNodes {nodes} />
</div>
