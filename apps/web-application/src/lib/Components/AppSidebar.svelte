<script lang="ts">
import { type Application, createSingleton } from "@disflow-team/local-data";
import ArrowLeft from "@lucide/svelte/icons/arrow-left";
import Bot from "@lucide/svelte/icons/bot";
import ChevronUp from "@lucide/svelte/icons/chevron-up";
import Command from "@lucide/svelte/icons/command";
import Container from "@lucide/svelte/icons/container";
import FileTerminal from "@lucide/svelte/icons/file-terminal";
import FileText from "@lucide/svelte/icons/file-text";
import House from "@lucide/svelte/icons/house";
import MessageSquareCode from "@lucide/svelte/icons/message-square-code";
import TerminalSquare from "@lucide/svelte/icons/terminal-square";
import { redirect } from "@sveltejs/kit";
import { onDestroy, onMount } from "svelte";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import * as DropdownMenu from "$lib/Components/ui/dropdown-menu";
import * as Sidebar from "$lib/Components/ui/sidebar";
import { isTauriRuntime } from "$lib/desktop/runtime";
import { chrome, isNavbarCollapsed } from "$lib/state/chrome.svelte";

const sidebar = Sidebar.useSidebar();

$effect(() => {
	chrome.navbarHidden = !sidebar.open && !sidebar.isMobile;
});

onDestroy(() => {
	chrome.navbarHidden = false;
});

let bots = $state<Application[]>([]);
const navbarCollapsed = $derived(isNavbarCollapsed());

onMount(() => {
	const db = createSingleton();
	db.appManager.getAll().then((v) => (bots = v));
	chrome.desktop = isTauriRuntime();
});

const id = page.params.id;
const currentPath = $derived(page.url.pathname);
const currentBot = $derived(bots.find((bot) => bot.id === id));

let botsFiltered = $derived(
	bots
		.filter(v => v.id !== id)
)

if(!id) redirect(404, "/404")

const generalHref = resolve("/[id]/editor", { id });
const variablesHref = resolve("/[id]/editor/bot/variables", { id });
const embedHref = resolve("/[id]/editor/bot/embed", { id });

const sidebarItemsLogic = $derived([
	{
		name: "Main file",
		icon: Bot,
		href: resolve("/[id]/editor/bot/main", { id }),
	},
	{
		name: "Commands",
		icon: Command,
		href: resolve("/[id]/editor/bot/commands", { id }),
	},
	{
		name: "Events",
		icon: FileTerminal,
		href: resolve("/[id]/editor/bot/events", { id }),
	},
	...(chrome.desktop
		? [
				{
					name: "Runner",
					icon: TerminalSquare,
					href: resolve("/[id]/editor/bot/runner", { id }),
				},
			]
		: []),
	{
		name: "README",
		icon: FileText,
		href: resolve("/[id]/editor/bot/readme", { id }),
	},
]);
</script>

<Sidebar.Root
	class={navbarCollapsed
		? "top-0 h-screen"
		: "top-14 h-[calc(100vh-3.5rem)]"}
	collapsible="icon"
>
	<Sidebar.Content>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<Sidebar.MenuButton
							size="sm"
							class="text-muted-foreground hover:text-foreground"
						>
							{#snippet child({ props: _props })}
								<a href={resolve("/bots")} {..._props}>
									<ArrowLeft />
									Return to bots
								</a>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<div
					class="flex items-center gap-3 rounded-lg border border-white/5 bg-white/2 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
				>
					<div class="relative shrink-0">
						<img
							src={currentBot?.schema.avatar || "/DISFLOW_ICO.png"}
							alt=""
							class="size-9 rounded-full border border-white/10 bg-neutral-900 object-cover"
						/>
						<span
							class="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-sidebar bg-emerald-400"
						></span>
					</div>
					<div class="min-w-0 group-data-[collapsible=icon]:hidden">
						<p class="truncate text-sm font-medium">
							{currentBot?.name ?? "Loading application"}
						</p>
						<p class="truncate text-[11px] text-muted-foreground">
							Discord application
						</p>
					</div>
				</div>
			</Sidebar.GroupContent>
		</Sidebar.Group>
		<Sidebar.Group>
			<Sidebar.GroupContent>
				<Sidebar.GroupLabel
					class="group-data-[collapsible=icon]:pointer-events-none"
				>
					Overview
				</Sidebar.GroupLabel>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<Sidebar.MenuButton isActive={currentPath === generalHref}>
							<!-- Weird biome sveltekit support -->
							{#snippet child({ props: _props })}
								<a href={generalHref} {..._props}>
									<House />
									General
								</a>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.GroupContent>
			<Sidebar.GroupContent>
				<Sidebar.GroupLabel
					class="group-data-[collapsible=icon]:pointer-events-none"
				>
					Application Logic
				</Sidebar.GroupLabel>
				<Sidebar.Menu>
					{#each sidebarItemsLogic as item, i (i)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton
								isActive={currentPath === item.href ||
									currentPath.startsWith(`${item.href}/`)}
							>
								{#snippet child({ props: _props })}
									<a href={
										resolve(item.href as unknown as "/")
									} {..._props}>
										<item.icon />
										{item.name}
									</a>
								{/snippet}
							</Sidebar.MenuButton>
							{#if item.name === "Runner"}
								<Sidebar.MenuBadge
									class="bg-blue-500/15 text-[10px] font-semibold uppercase tracking-wider text-blue-300"
								>
									Beta
								</Sidebar.MenuBadge>
							{/if}
						</Sidebar.MenuItem>
					{/each}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
			<Sidebar.GroupContent>
				<Sidebar.GroupLabel
					class="group-data-[collapsible=icon]:pointer-events-none"
				>
					Environment
				</Sidebar.GroupLabel>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<Sidebar.MenuButton isActive={currentPath === variablesHref}>
							{#snippet child({ props: _props })}
								<!-- TODO: Add routes to environment -->
								<a href={variablesHref} {..._props}>
									<Container />
									Secrets
								</a>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.GroupContent>
			<Sidebar.GroupContent>
				<Sidebar.GroupLabel
					class="group-data-[collapsible=icon]:pointer-events-none"
				>
					Utilities
				</Sidebar.GroupLabel>
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<Sidebar.MenuButton isActive={currentPath === embedHref}>
							{#snippet child({ props: _props })}
								<a href={embedHref} {..._props}>
									<MessageSquareCode />
									Embed Maker
								</a>
							{/snippet}
						</Sidebar.MenuButton>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>
	<div class="flex items-center w-full justify-center">
		{#if sidebar.open}
			<Sidebar.Footer class="w-6/7">
				<Sidebar.Menu>
					<Sidebar.MenuItem>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props: _props })}
									<Sidebar.MenuButton {..._props}>
										{bots.find(v => v.id === id)?.name || "Select Application"}
										<ChevronUp class="ms-auto" />
									</Sidebar.MenuButton>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content class="w-(--bits-dropdown-menu-anchor-width)">
								{#each botsFiltered as bot, i (i)}
									<DropdownMenu.Item>
										<a href={resolve("/[id]/editor", { id: bot.id })}>{bot.name}</a>
									</DropdownMenu.Item>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					</Sidebar.MenuItem>
				</Sidebar.Menu>
			</Sidebar.Footer>
		{/if}
		<Sidebar.Trigger />
	</div>
</Sidebar.Root>
