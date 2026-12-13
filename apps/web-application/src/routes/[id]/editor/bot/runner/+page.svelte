<script lang="ts">
import { type Application, createSingleton } from "@disflow-team/local-data";
import { SudoMode } from "@disflow-team/utils";
import ArrowUpRight from "@lucide/svelte/icons/arrow-up-right";
import CircleAlert from "@lucide/svelte/icons/circle-alert";
import LoaderCircle from "@lucide/svelte/icons/loader-circle";
import Lock from "@lucide/svelte/icons/lock";
import Play from "@lucide/svelte/icons/play";
import Square from "@lucide/svelte/icons/square";
import Unlock from "@lucide/svelte/icons/unlock";
import { onMount } from "svelte";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import EmptyState from "$lib/Components/Dashboard/EmptyState.svelte";
import PageHeader from "$lib/Components/Dashboard/PageHeader.svelte";
import { Button } from "$lib/Components/ui/button";
import * as Dialog from "$lib/Components/ui/dialog";
import * as InputOTP from "$lib/Components/ui/input-otp";
import { isTauriRuntime } from "$lib/desktop/runtime";
import type {
	BotRunner,
	RunnerFailure,
	RunnerStatus,
} from "$lib/runner/botRunner";

const id = $derived(page.params.id ?? "");

let app = $state<Application | null>(null);
let runner = $state<BotRunner | null>(null);
let status = $state<RunnerStatus>("booting");
let loading = $state(true);
let errorMessage = $state<string | null>(null);
let failure = $state<RunnerFailure | null>(null);
let inTauri = $state(false);
let terminalElement = $state<HTMLDivElement | null>(null);
let booted = false;

let unlocked = $state(false);
let unlockOpen = $state(false);
let unlockPin = $state("");
let unlockError = $state<string | null>(null);
let unlocking = $state(false);
let runAfterUnlock = false;

const running = $derived(status === "running" || status === "installing");
const busyBooting = $derived(status === "booting");

const failureScopeLabel = $derived.by(() => {
	if (!failure) return "";
	if (failure.scope === "main") return "main file";
	if (failure.scope === "event")
		return `${failure.name ?? "this"} event`;

	return `/${failure.name ?? "this"} command`;
});

function editorHref(nodeId: string) {
	if (!failure) return "";

	const query = `?node=${encodeURIComponent(nodeId)}`;

	if (failure.scope === "main")
		return `${resolve("/[id]/editor/bot/main", { id })}${query}`;

	if (failure.scope === "event") {
		return `${resolve("/[id]/editor/bot/events/[event]", {
			id,
			event: failure.name ?? "",
		})}${query}`;
	}

	return `${resolve("/[id]/editor/bot/commands/[command]", {
		id,
		command: failure.name ?? "",
	})}${query}`;
}

const failingNode = $derived(failure?.node ?? failure?.value ?? null);
const failingHref = $derived(
	failingNode ? editorHref(failingNode.id) : null,
);
const dataNodeHref = $derived(
	failure?.node && failure?.value ? editorHref(failure.value.id) : null,
);

const statusLabel: Record<RunnerStatus, string> = {
	booting: "Starting runtime",
	ready: "Ready",
	installing: "Installing dependencies",
	running: "Running",
	stopped: "Stopped",
	error: "Error",
};

onMount(() => {
	inTauri = isTauriRuntime();
	unlocked = SudoMode.isSudo();

	if (!inTauri) {
		loading = false;
		return;
	}

	void load();

	return () => {
		void runner?.dispose();
		runner = null;
	};
});

$effect(() => {
	if (!inTauri || booted || !terminalElement) return;

	booted = true;
	void boot(terminalElement);
});

async function load() {
	loading = true;
	errorMessage = null;

	try {
		if (!id) return;

		const found = await createSingleton().appManager.get(id);
		app = found ?? null;
	} catch (cause) {
		errorMessage =
			cause instanceof Error
				? cause.message
				: "Unable to load this application.";
	} finally {
		loading = false;
	}
}

async function boot(container: HTMLElement) {
	try {
		const { BotRunner: Runner } = await import("$lib/runner/botRunner");

		runner = new Runner({
			onStatus: (next) => {
				status = next;
			},
			onFailure: (next) => {
				failure = next;
			},
		});

		await runner.attach(container);
	} catch (cause) {
		status = "error";
		errorMessage =
			cause instanceof Error
				? cause.message
				: "Unable to start the virtual environment.";
	}
}

function requestRun() {
	if (!app || !runner) return;

	errorMessage = null;
	failure = null;

	if (!SudoMode.isSudo()) {
		runAfterUnlock = true;
		unlockPin = "";
		unlockError = null;
		unlockOpen = true;
		return;
	}

	void startRun();
}

async function startRun() {
	if (!app || !runner) return;

	try {
		await runner.run(app);
	} catch (cause) {
		errorMessage =
			cause instanceof Error ? cause.message : "Unable to run this bot.";
	}
}

function stopRun() {
	runner?.stop();
}

async function confirmUnlock() {
	if (unlockPin.length !== 6) {
		unlockError = "Enter your 6-digit passcode.";
		return;
	}

	unlocking = true;
	unlockError = null;

	try {
		const success = await SudoMode.enterSudo(unlockPin);

		if (!success) {
			unlockError = "That passcode is incorrect.";
			return;
		}

		unlocked = true;
		unlockOpen = false;

		if (runAfterUnlock) {
			runAfterUnlock = false;
			void startRun();
		}
	} catch (cause) {
		unlockError =
			cause instanceof Error ? cause.message : "Unable to unlock.";
	} finally {
		unlocking = false;
	}
}

function lock() {
	SudoMode.exitSudo();
	unlocked = false;
}
</script>

<svelte:head>
	<title>{app?.name ?? "Bot"} · Runner</title>
</svelte:head>

<div class="min-h-full pb-16">
	<div class="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
		<PageHeader
			title="Runner"
			description="Start your bot inside a virtual Node.js environment. The token and environment variables are decrypted in memory and injected into the runtime for this run only."
		>
			{#if unlocked}
				<Button variant="outline" size="sm" onclick={lock}>
					<Lock class="size-4" />
					Lock
				</Button>
			{:else}
				<Button
					variant="outline"
					size="sm"
					onclick={() => {
						runAfterUnlock = false;
						unlockPin = "";
						unlockError = null;
						unlockOpen = true;
					}}
				>
					<Unlock class="size-4" />
					Unlock
				</Button>
			{/if}

			{#if running}
				<Button variant="destructive" class="h-10 gap-2 px-4" onclick={stopRun}>
					<Square class="size-4" />
					Stop
				</Button>
			{:else}
				<Button
					class="h-10 gap-2 bg-blue-600 px-4 text-white shadow-lg shadow-blue-950/40 hover:bg-blue-500"
					onclick={requestRun}
					disabled={!app || !runner || busyBooting}
				>
					{#if busyBooting}
						<LoaderCircle class="size-4 animate-spin" />
						Starting…
					{:else}
						<Play class="size-4" />
						Run
					{/if}
				</Button>
			{/if}
		</PageHeader>

		<div
			class="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/6 px-4 py-3 text-sm text-amber-200/80"
		>
			<CircleAlert class="mt-0.5 size-4 shrink-0" />
			<p>
				Testing mode. To host a bot 24/7, export and follow its readme
				instructions.
			</p>
		</div>

		{#if errorMessage}
			<div
				class="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
			>
				{errorMessage}
			</div>
		{/if}

		{#if failure && failingNode && failingHref}
			<div
				class="flex flex-col gap-3 rounded-xl border border-red-500/20 bg-red-500/8 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
			>
				<div class="min-w-0">
					<p class="text-sm font-medium text-red-200">
						The bot failed in the {failureScopeLabel}
					</p>
					<p class="truncate text-xs text-red-300/70">
						<span class="font-mono">{failingNode.label}</span>
						<span class="text-red-300/50">(#{failingNode.id})</span>
						{#if failure.node && failure.value}
							<span class="text-red-300/50">
								· data: {failure.value.label} (#{failure.value.id})
							</span>
						{/if}
					</p>
				</div>
				<div class="flex shrink-0 flex-wrap items-center gap-2">
					<Button
						href={failingHref}
						size="sm"
						variant="outline"
						class="border-red-500/30 text-red-200 hover:bg-red-500/10"
					>
						<ArrowUpRight class="size-4" />
						Open failing node
					</Button>
					{#if dataNodeHref}
						<Button
							href={dataNodeHref}
							size="sm"
							variant="ghost"
							class="text-red-200/70 hover:text-red-100"
						>
							Open data node
						</Button>
					{/if}
				</div>
			</div>
		{/if}

		{#if !inTauri}
			<EmptyState
				icon={Lock}
				title="The runner is desktop only"
				description="Open this workspace in the DisFlow desktop application to run your bot in a virtual Node.js environment."
			/>
		{:else if loading}
			<div
				class="h-[60vh] min-h-90 animate-pulse rounded-xl border border-white/5 bg-white/3"
			></div>
		{:else if !app}
			<EmptyState
				icon={Lock}
				title="Application not found"
				description="This application does not exist in the local workspace. It may have been deleted."
			/>
		{:else}
			<div
				class="overflow-hidden rounded-xl border border-white/10 bg-[#09090b] shadow-2xl shadow-black/40"
			>
				<div
					class="flex items-center gap-2 border-b border-white/5 bg-white/2 px-4 py-2.5"
				>
					<span
						class="size-2.5 shrink-0 rounded-full {status === 'running'
							? 'bg-emerald-400'
							: status === 'error'
								? 'bg-red-400'
								: status === 'booting' || status === 'installing'
									? 'bg-amber-400'
									: 'bg-neutral-500'}"
						role="img"
						aria-label={statusLabel[status]}
						title={statusLabel[status]}
					></span>
					<p class="ml-2 truncate font-mono text-[11px] text-muted-foreground">
						{app.name}
					</p>
				</div>
				<div class="relative p-3">
					<div
						bind:this={terminalElement}
						class="h-[60vh] min-h-90 w-full overflow-hidden rounded-md"
					></div>
					{#if busyBooting}
						<div
							class="absolute inset-0 flex items-center justify-center gap-3 rounded-md bg-[#09090b]/80 text-sm text-muted-foreground backdrop-blur-sm"
						>
							<LoaderCircle class="size-4 animate-spin" />
							Starting the virtual Node.js environment…
						</div>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>

<Dialog.Root
	bind:open={unlockOpen}
	onOpenChange={(open) => {
		if (!open) {
			runAfterUnlock = false;
			unlockPin = "";
			unlockError = null;
		}
	}}
>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-lg">Unlock to run</Dialog.Title>
			<Dialog.Description>
				Enter your 6-digit passcode to decrypt this bot's token and
				environment variables for the test run.
			</Dialog.Description>
		</Dialog.Header>

		<InputOTP.Root maxlength={6} class="justify-center" bind:value={unlockPin}>
			{#snippet children({ cells: _cells })}
				<InputOTP.Group>
					{#each _cells.slice(0, 3) as cell (cell)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
				<InputOTP.Separator />
				<InputOTP.Group>
					{#each _cells.slice(3, 6) as cell (cell)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
			{/snippet}
		</InputOTP.Root>

		{#if unlockError}
			<p
				class="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-center text-xs text-red-300"
			>
				{unlockError}
			</p>
		{/if}

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (unlockOpen = false)}>
				Cancel
			</Button>
			<Button
				class="bg-blue-600 text-white hover:bg-blue-500"
				disabled={unlocking || unlockPin.length !== 6}
				onclick={confirmUnlock}
			>
				{unlocking ? "Unlocking…" : "Unlock and run"}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
