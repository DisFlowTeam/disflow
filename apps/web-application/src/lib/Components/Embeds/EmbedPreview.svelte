<script lang="ts">
import type { EmbedPresetInput } from "@disflow-team/local-data";
import { formatMessageTime } from "$lib/embeds/format";
import { isHttpUrl, resolveEmbedPreview } from "$lib/embeds/model";
import DiscordMarkdown from "./DiscordMarkdown.svelte";

let {
	preset,
	botName = "Your bot",
	botAvatar,
	samples = {},
}: {
	preset: EmbedPresetInput;
	botName?: string;
	botAvatar?: string;
	samples?: Record<string, string>;
} = $props();

const resolved = $derived(resolveEmbedPreview(preset, samples));
const initial = $derived((botName.trim().charAt(0) || "D").toUpperCase());
const now = new Date();
const footerTimestamp = `Today at ${formatMessageTime(now)}`;
</script>

<div
	class="rounded-xl border border-white/5 bg-[#313338] p-4 text-[#DBDEE1] sm:p-5"
>
	<div class="flex items-start gap-3">
		<div
			class="mt-0.5 flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#5865F2] text-sm font-semibold text-white"
		>
			{#if botAvatar && isHttpUrl(botAvatar)}
				<img src={botAvatar} alt="" class="size-full object-cover" />
			{:else}
				{initial}
			{/if}
		</div>

		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-baseline gap-1.5">
				<span class="text-sm font-medium text-white">{botName}</span>
				<span
					class="rounded bg-[#5865F2] px-1 py-px text-[9px] font-semibold tracking-wide text-white uppercase"
				>
					App
				</span>
				<span class="text-[11px] text-[#949BA4]">
					Today at {formatMessageTime(now)}
				</span>
			</div>

			<div class="mt-2 max-w-[432px]">
				<div
					class="overflow-hidden rounded border-l-4 bg-[#2B2D31]"
					style:border-color={resolved.color}
				>
					{#if resolved.isEmpty}
						<p class="p-4 text-sm text-[#949BA4]">
							Fill in the form to see your embed preview.
						</p>
					{:else}
						<div class="flex gap-3 p-4">
							<div class="min-w-0 flex-1 space-y-2">
								{#if resolved.author}
									<div class="flex items-center gap-2">
										{#if resolved.author.iconUrl && isHttpUrl(resolved.author.iconUrl)}
											<img
												src={resolved.author.iconUrl}
												alt=""
												class="size-6 rounded-full object-cover"
											/>
										{/if}
										{#if resolved.author.url && isHttpUrl(resolved.author.url)}
											<a
												href={resolved.author.url}
												target="_blank"
												rel="noreferrer noopener"
												class="truncate text-xs font-semibold text-white hover:underline"
											>
												{resolved.author.name}
											</a>
										{:else}
											<span class="truncate text-xs font-semibold text-white">
												{resolved.author.name}
											</span>
										{/if}
									</div>
								{/if}

								{#if resolved.title.trim().length > 0}
									{#if resolved.titleUrl && isHttpUrl(resolved.titleUrl)}
										<a
											href={resolved.titleUrl}
											target="_blank"
											rel="noreferrer noopener"
											class="block text-base font-semibold text-[#00A8FC] hover:underline"
										>
											{resolved.title}
										</a>
									{:else}
										<h3 class="text-base font-semibold text-white">
											{resolved.title}
										</h3>
									{/if}
								{/if}

								{#if resolved.description.trim().length > 0}
									<DiscordMarkdown
										source={resolved.description}
										class="text-sm leading-relaxed break-words text-[#DBDEE1]"
									/>
								{/if}

								{#if resolved.fields.length > 0}
									<div class="grid grid-cols-3 gap-2 pt-1">
										{#each resolved.fields as field, index (index)}
											<div
												class={field.inline
													? "col-span-1 min-w-0"
													: "col-span-3 min-w-0"}
											>
												<DiscordMarkdown
													source={field.name}
													class="text-xs font-semibold break-words text-white"
												/>
												<DiscordMarkdown
													source={field.value}
													class="mt-0.5 text-xs leading-relaxed break-words text-[#DBDEE1]"
												/>
											</div>
										{/each}
									</div>
								{/if}
							</div>

							{#if resolved.thumbnail && isHttpUrl(resolved.thumbnail)}
								<img
									src={resolved.thumbnail}
									alt=""
									class="size-20 shrink-0 rounded object-cover"
								/>
							{/if}
						</div>

						{#if resolved.image && isHttpUrl(resolved.image)}
							<img
								src={resolved.image}
								alt=""
								class="max-h-64 w-full object-cover"
							/>
						{/if}

						{#if resolved.footer || resolved.timestamp}
							<div
								class="flex flex-wrap items-center gap-1.5 px-4 pb-3 text-[11px] text-[#949BA4]"
							>
								{#if resolved.footer?.iconUrl && isHttpUrl(resolved.footer.iconUrl)}
									<img
										src={resolved.footer.iconUrl}
										alt=""
										class="size-5 rounded-full object-cover"
									/>
								{/if}
								{#if resolved.footer?.text}
									<span>{resolved.footer.text}</span>
								{/if}
								{#if resolved.footer?.text && resolved.timestamp}
									<span>•</span>
								{/if}
								{#if resolved.timestamp}
									<time datetime={now.toISOString()}>
										{footerTimestamp}
									</time>
								{/if}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	</div>
</div>
