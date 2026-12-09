<script lang="ts">
import type { EmbedPresetField } from "@disflow-team/local-data";
import ArrowDown from "@lucide/svelte/icons/arrow-down";
import ArrowUp from "@lucide/svelte/icons/arrow-up";
import Plus from "@lucide/svelte/icons/plus";
import Trash2 from "@lucide/svelte/icons/trash-2";
import { Button } from "$lib/Components/ui/button";
import Input from "$lib/Components/ui/input/input.svelte";
import Textarea from "$lib/Components/ui/textarea/textarea.svelte";
import {
	EMBED_LIMITS,
	type EmbedValidationIssue,
} from "$lib/embeds/model";

let {
	fields = $bindable(),
	issues = [],
}: {
	fields: EmbedPresetField[];
	issues?: EmbedValidationIssue[];
} = $props();

function fieldError(field: string) {
	return issues.find((issue) => issue.field === field)?.message;
}

function addField() {
	if (fields.length >= EMBED_LIMITS.fields) return;

	fields.push({ name: "", value: "", inline: false });
}

function removeField(index: number) {
	fields.splice(index, 1);
}

function moveField(index: number, direction: -1 | 1) {
	const target = index + direction;

	if (target < 0 || target >= fields.length) return;

	const [field] = fields.splice(index, 1);
	fields.splice(target, 0, field);
}
</script>

<section
	class="rounded-xl border border-white/5 bg-card/40 p-5"
	aria-labelledby="embed-fields-heading"
>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h2 id="embed-fields-heading" class="text-sm font-medium">Fields</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				Up to {EMBED_LIMITS.fields} fields. Inline fields sit side by side on
				wide screens.
			</p>
		</div>
		<div class="flex items-center gap-3">
			<span class="text-[11px] text-muted-foreground">
				{fields.length}/{EMBED_LIMITS.fields}
			</span>
			<Button
				variant="outline"
				size="sm"
				class="gap-1.5"
				disabled={fields.length >= EMBED_LIMITS.fields}
				onclick={addField}
			>
				<Plus class="size-3.5" />
				Add field
			</Button>
		</div>
	</div>

	{#if fieldError("fields")}
		<p class="mt-3 text-xs text-red-400">{fieldError("fields")}</p>
	{/if}

	{#if fields.length === 0}
		<div
			class="mt-4 rounded-lg border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-xs text-muted-foreground"
		>
			No fields yet. Add one to show key/value pairs in the embed.
		</div>
	{:else}
		<div class="mt-4 space-y-3">
			{#each fields as field, index (index)}
				<div class="rounded-lg border border-white/5 bg-black/20 p-3">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span
							class="text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase"
						>
							Field {index + 1}
						</span>
						<div class="flex items-center gap-1">
							<label
								class="mr-1 flex items-center gap-1.5 text-[11px] text-muted-foreground"
							>
								<input
									type="checkbox"
									class="size-3.5 accent-blue-600"
									checked={field.inline === true}
									onchange={(event) => {
										field.inline = (
											event.currentTarget as HTMLInputElement
										).checked;
									}}
								/>
								Inline
							</label>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={`Move field ${index + 1} up`}
								title="Move up"
								disabled={index === 0}
								onclick={() => moveField(index, -1)}
							>
								<ArrowUp class="size-3.5" />
							</Button>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={`Move field ${index + 1} down`}
								title="Move down"
								disabled={index === fields.length - 1}
								onclick={() => moveField(index, 1)}
							>
								<ArrowDown class="size-3.5" />
							</Button>
							<Button
								variant="ghost"
								size="icon-sm"
								class="text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
								aria-label={`Remove field ${index + 1}`}
								title="Remove field"
								onclick={() => removeField(index)}
							>
								<Trash2 class="size-3.5" />
							</Button>
						</div>
					</div>

					<div class="mt-2 grid gap-3 sm:grid-cols-2">
						<div class="space-y-1">
							<Input
								value={field.name}
								placeholder="Field name"
								oninput={(event) => {
									field.name = (event.currentTarget as HTMLInputElement).value;
								}}
							/>
							<div class="flex items-center justify-between gap-2">
								{#if fieldError(`fields.${index}.name`)}
									<p class="text-[11px] text-red-400">
										{fieldError(`fields.${index}.name`)}
									</p>
								{:else}
									<span class="text-[10px] text-muted-foreground"
										>Name</span
									>
								{/if}
								<span
									class="text-[10px] {field.name.length > EMBED_LIMITS.fieldName
										? 'text-red-400'
										: 'text-muted-foreground'}"
								>
									{field.name.length}/{EMBED_LIMITS.fieldName}
								</span>
							</div>
						</div>

						<div class="space-y-1">
							<Textarea
								value={field.value}
								rows={2}
								placeholder="Field value"
								class="min-h-20 resize-y"
								oninput={(event) => {
									field.value = (event.currentTarget as HTMLTextAreaElement).value;
								}}
							/>
							<div class="flex items-center justify-between gap-2">
								{#if fieldError(`fields.${index}.value`)}
									<p class="text-[11px] text-red-400">
										{fieldError(`fields.${index}.value`)}
									</p>
								{:else}
									<span class="text-[10px] text-muted-foreground"
										>Value</span
									>
								{/if}
								<span
									class="text-[10px] {field.value.length >
									EMBED_LIMITS.fieldValue
										? 'text-red-400'
										: 'text-muted-foreground'}"
								>
									{field.value.length}/{EMBED_LIMITS.fieldValue}
								</span>
							</div>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>
