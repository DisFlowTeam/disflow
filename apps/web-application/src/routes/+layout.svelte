<script lang="ts">
import { ModeWatcher } from "mode-watcher";
import { onMount } from "svelte";
import Navbar from "$lib/Components/Navbar.svelte";
import { isTauriRuntime } from "$lib/desktop/runtime";
import { chrome, isNavbarCollapsed } from "$lib/state/chrome.svelte";
import "../app.css";
let { children } = $props();

onMount(() => {
	chrome.desktop = isTauriRuntime();
});

const navbarCollapsed = $derived(isNavbarCollapsed());
</script>

<ModeWatcher defaultMode="dark" />
<div>
	{#if !navbarCollapsed}
		<Navbar />
	{/if}
	<div
		class="w-screen {navbarCollapsed
			? 'h-screen'
			: 'mt-14 h-[calc(100vh-3.5rem)]'}"
	>
		{@render children()}
	</div>
</div>
