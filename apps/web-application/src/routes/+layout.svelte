<script lang="ts">
import { ModeWatcher } from "mode-watcher";
import { page } from "$app/state";
import Navbar from "$lib/Components/Navbar.svelte";
import { chrome } from "$lib/state/chrome.svelte";
import "../app.css";
let { children } = $props();
</script>

<ModeWatcher defaultMode="dark" />
<div>
	{#if !chrome.navbarHidden}
		<Navbar />
	{/if}
	<div
		class="w-screen {chrome.navbarHidden
			? 'h-screen'
			: 'mt-14 h-[calc(100vh-3.5rem)]'}"
	>
		{@render children()}
	</div>
</div>
