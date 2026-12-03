<script lang="ts">
	import {
		Application,
		createSingleton,
	} from "@disflow-team/local-data";
	import { SudoMode } from "@disflow-team/utils";
	import FileUp from "@lucide/svelte/icons/file-up";
	import Upload from "@lucide/svelte/icons/upload";
	import { Button, buttonVariants } from "$lib/Components/ui/button";
	import * as Dialog from "$lib/Components/ui/dialog";
	import Input from "$lib/Components/ui/input/input.svelte";
	import * as InputOTP from "$lib/Components/ui/input-otp";
	import Label from "$lib/Components/ui/label/label.svelte";

	interface BotInfo {
		avatar?: string;
		username: string;
		id: string;
	}

	type UploadState = "new" | "confirm" | "digits" | "error" | "success";

	const {
		refresh,
	}: {
		refresh: () => unknown;
	} = $props();

	let isOpen = $state(false);
	let uploadState = $state<UploadState>("new");
	let loading = $state(false);
	let message = $state<string | null>(null);

	let token = $state("");
	let otp = $state("");
	let payload = $state<Record<string, unknown> | null>(null);
	let fileName = $state("");
	let botInfo = $state<BotInfo | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);

	function reset() {
		uploadState = "new";
		token = "";
		otp = "";
		payload = null;
		fileName = "";
		botInfo = null;
		message = null;

		if (fileInput) fileInput.value = "";
	}

	async function handleFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];

		message = null;

		if (!file) {
			payload = null;
			fileName = "";
			return;
		}

		try {
			const parsed = JSON.parse(await file.text()) as unknown;

			if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
				throw new Error("That file is not a valid DisFlow project.");
			}

			payload = parsed as Record<string, unknown>;
			fileName = file.name;
		} catch (cause) {
			payload = null;
			fileName = "";
			message =
				cause instanceof Error
					? cause.message
					: "Unable to read that project file.";
		}
	}

	async function handleImport() {
		if (!payload || !token.trim()) return;

		loading = true;
		message = null;

		try {
			const response = await fetch("/api/bot/info", {
				headers: {
					"X-Discord-Token": token.trim(),
				},
			});

			if (!response.ok) {
				message =
					"That token could not be verified. Check it and try again.";
				return;
			}

			const info = (await response.json()) as BotInfo;

			if (typeof payload.id === "string" && payload.id !== info.id) {
				message = "That token belongs to a different bot than this project.";
				return;
			}

			botInfo = info;
			uploadState = "confirm";
		} catch {
			message = "Something went wrong while verifying that token.";
		} finally {
			loading = false;
		}
	}

	async function handleConfirm() {
		if (!SudoMode.isSudo()) {
			uploadState = "digits";
			return;
		}

		await finalize();
	}

	async function finalize() {
		if (!payload || !botInfo) return;

		loading = true;
		message = null;

		try {
			if (!SudoMode.isSudo()) {
				const success = await SudoMode.enterSudo(otp);

				if (!success) {
					uploadState = "error";
					message = "That passcode is incorrect.";
					return;
				}
			}

			const restored = await Application.deserialize(payload);
			const db = createSingleton();

			if (await db.applications.get(restored.id)) {
				uploadState = "error";
				message = "A bot with this application id already exists.";
				return;
			}

			restored.schema.name = botInfo.username;
			restored.schema.avatar = botInfo.avatar;
			restored.schema.token = await Application.encryptString(token.trim());
			restored.schema.lastModified = new Date();

			await db.applications.add(restored.schema);

			uploadState = "success";
			refresh();
		} catch (cause) {
			uploadState = "error";
			message =
				cause instanceof Error
					? cause.message
					: "Unable to import that project.";
		} finally {
			loading = false;
		}
	}
</script>

<Dialog.Root
	bind:open={isOpen}
	onOpenChange={(open) => {
		if (loading) {
			isOpen = true;
			return;
		}

		if (!open) reset();
	}}
>
	<Dialog.Trigger
		type="button"
		class="{buttonVariants({ variant: 'outline', size: 'lg' })} gap-2"
	>
		<Upload class="size-4" />
		Upload
	</Dialog.Trigger>

	<Dialog.Content>
		{#if uploadState === "new"}
			<Dialog.Header>
				<Dialog.Title>Import a project</Dialog.Title>
				<Dialog.Description>
					Restore a bot from a <code class="font-mono text-xs">.df</code> file and
					connect it with its Discord token.
				</Dialog.Description>
			</Dialog.Header>

			<div class="grid gap-4">
				<div class="grid gap-3">
					<Label>Project file<span class="text-red-400">*</span></Label>
					<input
						bind:this={fileInput}
						type="file"
						accept=".df,application/json"
						class="hidden"
						onchange={handleFileChange}
					/>
					<Button
						type="button"
						variant="outline"
						class="justify-start gap-2"
						onclick={() => fileInput?.click()}
					>
						<FileUp class="size-4" />
						<span class="truncate">
							{fileName || "Choose a .df file"}
						</span>
					</Button>
				</div>

				<div class="grid gap-3">
					<Label>Discord Bot Token<span class="text-red-400">*</span></Label>
					<Input
						bind:value={token}
						placeholder="Your Discord token"
						required
						class="placeholder-shown:border-red-400 placeholder-shown:border"
					/>
				</div>

				{#if message}
					<p class="text-xs text-red-400">{message}</p>
				{/if}
			</div>

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "destructive" })}
					>Cancel</Dialog.Close
				>
				<Button
					type="button"
					variant="outline"
					disabled={loading || !payload || !token.trim()}
					onclick={() => void handleImport()}
				>
					Continue
				</Button>
			</Dialog.Footer>
		{:else if uploadState === "confirm" && botInfo}
			<Dialog.Header>
				<Dialog.Title>Is this your bot?</Dialog.Title>
				<Dialog.Description>
					Make sure this is the bot you want to import this project for.
				</Dialog.Description>
			</Dialog.Header>

			<div>
				<img
					src={botInfo.avatar || "/DISFLOW_ICO.png"}
					alt={`${botInfo.username}'s avatar`}
					class="mx-auto h-36 w-36 rounded-full"
				/>
				<p class="mt-3 text-center text-2xl">{botInfo.username}</p>
			</div>

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "destructive" })}
					>Cancel</Dialog.Close
				>
				<Button
					type="button"
					variant="outline"
					disabled={loading}
					onclick={() => void handleConfirm()}
				>
					Confirm
				</Button>
			</Dialog.Footer>
		{:else if uploadState === "digits"}
			<Dialog.Header>
				<Dialog.Title>Passcode</Dialog.Title>
				<Dialog.Description>
					Enter your 6 digit passcode to import this project.
				</Dialog.Description>
			</Dialog.Header>

			<InputOTP.Root maxlength={6} class="justify-center" bind:value={otp}>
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

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "destructive" })}
					>Cancel</Dialog.Close
				>
				<Button
					type="button"
					variant="outline"
					disabled={loading || otp.length !== 6}
					onclick={() => void finalize()}
				>
					Import
				</Button>
			</Dialog.Footer>
		{:else if uploadState === "success"}
			<Dialog.Header>
				<Dialog.Title>Project imported</Dialog.Title>
				<Dialog.Description>
					{botInfo?.username ?? "Your bot"} is ready in this workspace.
				</Dialog.Description>
			</Dialog.Header>

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "outline" })}
					>Close</Dialog.Close
				>
			</Dialog.Footer>
		{:else if uploadState === "error"}
			<Dialog.Header>
				<Dialog.Title>Import failed</Dialog.Title>
				<Dialog.Description>
					{message ?? "Something went wrong while importing that project."}
				</Dialog.Description>
			</Dialog.Header>

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "outline" })}
					>OK</Dialog.Close
				>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
