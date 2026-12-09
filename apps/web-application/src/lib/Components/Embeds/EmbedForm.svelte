<script lang="ts">
import type { EmbedPresetInput } from "@disflow-team/local-data";
import Input from "$lib/Components/ui/input/input.svelte";
import Label from "$lib/Components/ui/label/label.svelte";
import Textarea from "$lib/Components/ui/textarea/textarea.svelte";
import {
	DEFAULT_EMBED_COLOR,
	EMBED_LIMITS,
	type EmbedValidationIssue,
	embedCharacterCount,
	normalizeHexColor,
	placeholderToken,
} from "$lib/embeds/model";
import EmbedFieldsEditor from "./EmbedFieldsEditor.svelte";

let {
	preset = $bindable(),
	issues = [],
}: {
	preset: EmbedPresetInput;
	issues?: EmbedValidationIssue[];
} = $props();

type Author = NonNullable<EmbedPresetInput["author"]>;
type Footer = NonNullable<EmbedPresetInput["footer"]>;

const issueMap = $derived.by(() => {
	const map = new Map<string, string>();

	for (const issue of issues) {
		if (!map.has(issue.field)) map.set(issue.field, issue.message);
	}

	return map;
});

const colorValue = $derived(
	normalizeHexColor(preset.color) ?? DEFAULT_EMBED_COLOR,
);
const totalCharacters = $derived(embedCharacterCount(preset));
const descriptionPlaceholder = `Say hello to ${placeholderToken("user")}!`;

function error(field: string) {
	return issueMap.get(field);
}

function setAuthor(patch: Partial<Author>) {
	preset.author = { name: "", ...preset.author, ...patch };
}

function setFooter(patch: Partial<Footer>) {
	preset.footer = { text: "", ...preset.footer, ...patch };
}
</script>

<div class="space-y-6">
	<section
		class="space-y-4 rounded-xl border border-white/5 bg-card/40 p-5"
		aria-labelledby="embed-identity-heading"
	>
		<div>
			<h2 id="embed-identity-heading" class="text-sm font-medium">
				Identity
			</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				The name identifies this embed in the Embed Maker and in generated
				nodes. It is separate from the embed title.
			</p>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<Label for="embed-name">Name</Label>
				<span
				class="text-xs {preset.name.length > EMBED_LIMITS.name
					? 'text-red-400'
					: 'text-muted-foreground'}"
			>
					{preset.name.length}/{EMBED_LIMITS.name}
				</span>
			</div>
			<Input
				id="embed-name"
				value={preset.name}
				maxlength={EMBED_LIMITS.name}
				autocomplete="off"
				oninput={(event) => {
					preset.name = (event.currentTarget as HTMLInputElement).value;
				}}
			/>
			{#if error("name")}
				<p class="text-xs text-red-400">{error("name")}</p>
			{:else}
				<p class="text-xs text-muted-foreground">
					1-64 characters. Letters, numbers, spaces, underscores and hyphens.
				</p>
			{/if}
		</div>

		<div class="space-y-2">
			<Label for="embed-color">Colour</Label>
			<div class="flex items-center gap-2">
				<input
					id="embed-color-picker"
					type="color"
					value={colorValue}
					aria-label="Pick embed colour"
					class="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent p-1"
					oninput={(event) => {
						preset.color = (
							event.currentTarget as HTMLInputElement
						).value.toUpperCase();
					}}
				/>
				<Input
					id="embed-color"
					value={preset.color ?? ""}
					placeholder="#5865F2"
					class="font-mono uppercase"
					autocomplete="off"
					oninput={(event) => {
						preset.color = (event.currentTarget as HTMLInputElement).value;
					}}
				/>
			</div>
			{#if error("color")}
				<p class="text-xs text-red-400">{error("color")}</p>
			{:else}
				<p class="text-xs text-muted-foreground">
					Hex colour used for the embed accent bar. Leave empty for Discord's
					default.
				</p>
			{/if}
		</div>
	</section>

	<section
		class="space-y-4 rounded-xl border border-white/5 bg-card/40 p-5"
		aria-labelledby="embed-content-heading"
	>
		<div>
			<h2 id="embed-content-heading" class="text-sm font-medium">Content</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				Use <code class="font-mono">{"{{{name}}}"}</code> anywhere to create an
				input on the generated node.
			</p>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<Label for="embed-title">Title</Label>
				<span
					class="text-xs {(preset.title?.length ?? 0) > EMBED_LIMITS.title
						? 'text-red-400'
						: 'text-muted-foreground'}"
				>
					{preset.title?.length ?? 0}/{EMBED_LIMITS.title}
				</span>
			</div>
			<Input
				id="embed-title"
				value={preset.title ?? ""}
				maxlength={EMBED_LIMITS.title}
				placeholder="Welcome message"
				oninput={(event) => {
					preset.title = (event.currentTarget as HTMLInputElement).value;
				}}
			/>
			{#if error("title")}
				<p class="text-xs text-red-400">{error("title")}</p>
			{/if}
		</div>

		<div class="space-y-2">
			<Label for="embed-title-url">Title URL</Label>
			<Input
				id="embed-title-url"
				value={preset.titleUrl ?? ""}
				placeholder="https://example.com"
				oninput={(event) => {
					preset.titleUrl = (event.currentTarget as HTMLInputElement).value;
				}}
			/>
			{#if error("titleUrl")}
				<p class="text-xs text-red-400">{error("titleUrl")}</p>
			{/if}
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<Label for="embed-description">Description</Label>
				<span
					class="text-xs {(preset.description?.length ?? 0) >
					EMBED_LIMITS.description
						? 'text-red-400'
						: 'text-muted-foreground'}"
				>
					{preset.description?.length ?? 0}/{EMBED_LIMITS.description}
				</span>
			</div>
			<Textarea
				id="embed-description"
				value={preset.description ?? ""}
				maxlength={EMBED_LIMITS.description}
				rows={6}
				placeholder={descriptionPlaceholder}
				class="min-h-32 resize-y"
				oninput={(event) => {
					preset.description = (
						event.currentTarget as HTMLTextAreaElement
					).value;
				}}
			/>
			{#if error("description")}
				<p class="text-xs text-red-400">{error("description")}</p>
			{:else}
				<p class="text-xs text-muted-foreground">
					Supports Discord markdown. Newlines are preserved.
				</p>
			{/if}
		</div>
	</section>

	<section
		class="space-y-4 rounded-xl border border-white/5 bg-card/40 p-5"
		aria-labelledby="embed-author-heading"
	>
		<div>
			<h2 id="embed-author-heading" class="text-sm font-medium">Author</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				Optional line above the title. The icon and URL are optional too.
			</p>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<Label for="embed-author-name">Name</Label>
				<span
					class="text-xs {(preset.author?.name.length ?? 0) > EMBED_LIMITS.author
						? 'text-red-400'
						: 'text-muted-foreground'}"
				>
					{preset.author?.name.length ?? 0}/{EMBED_LIMITS.author}
				</span>
			</div>
			<Input
				id="embed-author-name"
				value={preset.author?.name ?? ""}
				maxlength={EMBED_LIMITS.author}
				placeholder="Author name"
				oninput={(event) => {
					setAuthor({
						name: (event.currentTarget as HTMLInputElement).value,
					});
				}}
			/>
			{#if error("author.name")}
				<p class="text-xs text-red-400">{error("author.name")}</p>
			{/if}
		</div>

		<div class="grid gap-4 sm:grid-cols-2">
			<div class="space-y-2">
				<Label for="embed-author-url">URL</Label>
				<Input
					id="embed-author-url"
					value={preset.author?.url ?? ""}
					placeholder="https://example.com"
					oninput={(event) => {
						setAuthor({
							url: (event.currentTarget as HTMLInputElement).value,
						});
					}}
				/>
				{#if error("author.url")}
					<p class="text-xs text-red-400">{error("author.url")}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<Label for="embed-author-icon">Icon URL</Label>
				<Input
					id="embed-author-icon"
					value={preset.author?.iconUrl ?? ""}
					placeholder="https://example.com/icon.png"
					oninput={(event) => {
						setAuthor({
							iconUrl: (event.currentTarget as HTMLInputElement).value,
						});
					}}
				/>
				{#if error("author.iconUrl")}
					<p class="text-xs text-red-400">{error("author.iconUrl")}</p>
				{/if}
			</div>
		</div>
	</section>

	<section
		class="space-y-4 rounded-xl border border-white/5 bg-card/40 p-5"
		aria-labelledby="embed-footer-heading"
	>
		<div>
			<h2 id="embed-footer-heading" class="text-sm font-medium">
				Footer &amp; timestamp
			</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				The footer sits at the bottom of the embed. Turning on the timestamp
				adds the current time when the bot sends it.
			</p>
		</div>

		<div class="space-y-2">
			<div class="flex items-center justify-between gap-2">
				<Label for="embed-footer-text">Footer text</Label>
				<span
					class="text-xs {(preset.footer?.text.length ?? 0) > EMBED_LIMITS.footer
						? 'text-red-400'
						: 'text-muted-foreground'}"
				>
					{preset.footer?.text.length ?? 0}/{EMBED_LIMITS.footer}
				</span>
			</div>
			<Input
				id="embed-footer-text"
				value={preset.footer?.text ?? ""}
				maxlength={EMBED_LIMITS.footer}
				placeholder="Footer text"
				oninput={(event) => {
					setFooter({
						text: (event.currentTarget as HTMLInputElement).value,
					});
				}}
			/>
			{#if error("footer.text")}
				<p class="text-xs text-red-400">{error("footer.text")}</p>
			{/if}
		</div>

		<div class="space-y-2">
			<Label for="embed-footer-icon">Footer icon URL</Label>
			<Input
				id="embed-footer-icon"
				value={preset.footer?.iconUrl ?? ""}
				placeholder="https://example.com/icon.png"
				oninput={(event) => {
					setFooter({
						iconUrl: (event.currentTarget as HTMLInputElement).value,
					});
				}}
			/>
			{#if error("footer.iconUrl")}
				<p class="text-xs text-red-400">{error("footer.iconUrl")}</p>
			{/if}
		</div>

		<label
			class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/5 bg-black/20 px-3 py-2.5"
		>
			<input
				type="checkbox"
				class="size-4 accent-blue-600"
				checked={preset.timestamp === true}
				onchange={(event) => {
					preset.timestamp = (
						event.currentTarget as HTMLInputElement
					).checked;
				}}
			/>
			<span class="text-sm">Include timestamp</span>
		</label>
	</section>

	<section
		class="space-y-4 rounded-xl border border-white/5 bg-card/40 p-5"
		aria-labelledby="embed-media-heading"
	>
		<div>
			<h2 id="embed-media-heading" class="text-sm font-medium">Media</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				URLs for the thumbnail (top right) and the large image (below the
				content).
			</p>
		</div>

		<div class="space-y-2">
			<Label for="embed-thumbnail">Thumbnail URL</Label>
			<Input
				id="embed-thumbnail"
				value={preset.thumbnail ?? ""}
				placeholder="https://example.com/thumbnail.png"
				oninput={(event) => {
					preset.thumbnail = (event.currentTarget as HTMLInputElement).value;
				}}
			/>
			{#if error("thumbnail")}
				<p class="text-xs text-red-400">{error("thumbnail")}</p>
			{/if}
		</div>

		<div class="space-y-2">
			<Label for="embed-image">Image URL</Label>
			<Input
				id="embed-image"
				value={preset.image ?? ""}
				placeholder="https://example.com/image.png"
				oninput={(event) => {
					preset.image = (event.currentTarget as HTMLInputElement).value;
				}}
			/>
			{#if error("image")}
				<p class="text-xs text-red-400">{error("image")}</p>
			{/if}
		</div>
	</section>

	<EmbedFieldsEditor bind:fields={preset.fields} {issues} />

	<div class="flex items-center justify-end gap-2 text-xs">
		<span class="text-muted-foreground">Total characters</span>
		<span
			class="{totalCharacters > EMBED_LIMITS.total
				? 'text-red-400'
				: 'text-muted-foreground'} font-medium"
		>
			{totalCharacters}/{EMBED_LIMITS.total}
		</span>
	</div>
	{#if error("total")}
		<p class="text-right text-xs text-red-400">{error("total")}</p>
	{/if}
</div>
