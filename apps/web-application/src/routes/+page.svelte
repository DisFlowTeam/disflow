<script lang="ts">
import ArrowRight from "@lucide/svelte/icons/arrow-right";
import Bell from "@lucide/svelte/icons/bell";
import ExternalLink from "@lucide/svelte/icons/external-link";
import Gift from "@lucide/svelte/icons/gift";
import Hash from "@lucide/svelte/icons/hash";
import MessageSquare from "@lucide/svelte/icons/message-square";
import Pin from "@lucide/svelte/icons/pin";
import Plus from "@lucide/svelte/icons/plus";
import Search from "@lucide/svelte/icons/search";
import Sparkles from "@lucide/svelte/icons/sparkles";
import Users from "@lucide/svelte/icons/users";
import { onMount } from "svelte";
import { resolve } from "$app/paths";
import { Button } from "$lib/Components/ui/button";

const phrases = ["Hello World", "I am alive!", "Make yours now"];

let typed = $state("");

onMount(() => {
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
	let timer: ReturnType<typeof setTimeout> | undefined;
	let cancelled = false;
	let index = 0;
	let length = 0;
	let deleting = false;

	if (reducedMotion.matches) {
		typed = phrases[0];

		const swap = () => {
			if (cancelled) return;
			index = (index + 1) % phrases.length;
			typed = phrases[index];
			timer = setTimeout(swap, 2600);
		};

		timer = setTimeout(swap, 2600);

		return () => {
			cancelled = true;
			if (timer) clearTimeout(timer);
		};
	}

	const step = () => {
		if (cancelled) return;

		const phrase = phrases[index];

		if (deleting) {
			length = Math.max(0, length - 1);
			typed = phrase.slice(0, length);

			if (length === 0) {
				deleting = false;
				index = (index + 1) % phrases.length;
				timer = setTimeout(step, 420);
			} else {
				timer = setTimeout(step, 32);
			}

			return;
		}

		length = Math.min(phrase.length, length + 1);
		typed = phrase.slice(0, length);

		if (length === phrase.length) {
			deleting = true;
			timer = setTimeout(step, 1900);
			return;
		}

		timer = setTimeout(step, 68 + Math.random() * 42);
	};

	timer = setTimeout(step, 550);

	return () => {
		cancelled = true;
		if (timer) clearTimeout(timer);
	};
});
</script>

<svelte:head>
	<title>DisFlow · Graph into a live bot</title>
	<meta
		name="description"
		content="Wire an On Message event into a Send Message action and watch it come to life. DisFlow turns visual node graphs into ready-to-run Discord.js bots."
	/>
</svelte:head>

<div class="relative h-full overflow-x-hidden overflow-y-auto bg-[#06080d]">
	<div
		class="pointer-events-none absolute inset-x-0 top-0 z-0 h-168 overflow-hidden"
	>
		<div
			class="absolute top-56 left-1/2 h-120 w-3xl -translate-x-1/2 rounded-full bg-blue-500/20 blur-[120px]"
		></div>
		<div
			class="absolute top-24 left-[12%] size-72 rounded-full bg-orange-500/10 blur-[100px]"
		></div>
		<div
			class="absolute top-16 right-[10%] size-72 rounded-full bg-violet-500/10 blur-[100px]"
		></div>
	</div>

	<main
		class="relative z-10 mx-auto flex min-h-full w-full max-w-7xl flex-col px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16"
	>
		<header class="mx-auto max-w-3xl text-center">
			<div
				class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/70 backdrop-blur"
			>
				<Sparkles class="size-3.5 text-blue-300" />
				Visual Discord bot builder
			</div>

			<h1
				class="mt-6 text-4xl font-semibold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl"
			>
				Graph into a
				<span
					class="bg-linear-to-r from-blue-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent"
				>
					live bot.
				</span>
			</h1>

			<p
				class="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty text-white/55 sm:text-lg"
			>
				Wire On Message into Send Message and see your bot come to life without coding. Build it on a visual canvas
				and get a runnable ZIP file that stays yours.
			</p>

			<div class="mt-8 flex flex-wrap justify-center gap-3">
				<Button
					href={resolve("/bots")}
					class="h-11 gap-2 bg-blue-600 px-5 text-white shadow-lg shadow-blue-950/40 hover:bg-blue-500"
				>
					Open workspace
					<ArrowRight class="size-4" />
				</Button>
				<Button
					href="https://github.com/DisFlowTeam/disflow"
					target="_blank"
					rel="noreferrer"
					variant="outline"
					class="h-11 gap-2 border-white/15 bg-white/5 px-5 text-white hover:bg-white/10 hover:text-white"
				>
					<ExternalLink class="size-4" />
					View source
				</Button>
			</div>

		</header>

		<section class="relative mt-12 lg:mt-14">
			<div
				class="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/10 bg-[#0b0e15] shadow-2xl shadow-black/60"
			>
				<div
					class="pointer-events-none absolute inset-0"
					style="background-image: radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px); background-size: 22px 22px;"
				></div>

				<div
					class="relative flex items-center gap-3 border-b border-white/5 bg-[#0b0e15] px-4 py-3"
				>
					<div class="flex min-w-0 items-center gap-2 text-[11px]">
						<span
							class="grid size-5 shrink-0 place-items-center rounded bg-white/5 text-white/60"
						>
							<MessageSquare class="size-3" />
						</span>
						<span class="font-medium text-white/70">Message Event</span>
					</div>
				</div>

				<div class="relative px-6 py-10 sm:px-10 lg:py-14">
					<div
						class="relative flex flex-col items-center gap-10 xl:flex-row xl:items-center xl:gap-4"
					>
						<div
							class="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-[#e5484d]/60 via-[#f59e0b]/50 to-[#eab308]/60 xl:hidden"
						></div>

						<!-- On Message node -->
						<div
							class="relative z-10 w-full max-w-[16rem] shrink-0 xl:w-56"
						>
							<div
								class="relative rounded-xl opacity-75 shadow-2xl shadow-black/50 backdrop-blur-[2px]"
							>
								<div
									class="rounded-t-xl bg-[#a82f2f] px-3 py-2.5"
								>
									<span class="text-[13px] font-semibold text-white">
										On Message
									</span>
								</div>

								<div class="rounded-b-xl bg-[#2f191d] p-3">
									<div
										class="flex items-center gap-2 rounded-md border-white/10 bg-[#e5484d]/10 px-2 py-1.5"
									>
										<span class="size-1.5 rounded-full bg-[#E5484D]"></span>
										<span class="text-[11px] text-white/70">run</span>
									</div>

									<p class="mt-2 text-[10px] leading-relaxed text-white/35">
										Runs every time someone sends a message in a server.
									</p>
								</div>

								<span
									aria-hidden="true"
									class="absolute top-1/2 -right-1.5 size-3 -translate-y-1/2 rounded-full border-2 border-[#0b0e15] bg-[#E5484D]"
								></span>
							</div>
						</div>

						<div class="hidden flex-1 xl:block" aria-hidden="true">
							<svg
								aria-hidden="true"
								class="h-0.5 w-full overflow-visible"
								viewBox="0 0 100 2"
								preserveAspectRatio="none"
								fill="none"
							>
								<defs>
									<linearGradient
										id="flow-line-a"
										gradientUnits="userSpaceOnUse"
										x1="0"
										y1="0"
										x2="100"
										y2="0"
									>
										<stop offset="0%" stop-color="#e5484d" />
										<stop offset="100%" stop-color="#f59e0b" />
									</linearGradient>
								</defs>
								<line
									x1="0"
									y1="1"
									x2="100"
									y2="1"
									stroke="url(#flow-line-a)"
									stroke-width="2"
									stroke-linecap="round"
									vector-effect="non-scaling-stroke"
									class="flow-line"
								/>
							</svg>
						</div>

						<!-- Mock Discord client -->
						<div class="relative z-10 w-full max-w-sm shrink-0">
							<div
								class="overflow-hidden rounded-xl border border-black/40 bg-[#313338] shadow-2xl shadow-black/60"
							>
								<div class="flex">
									<aside
										class="hidden w-14 shrink-0 flex-col items-center gap-2 bg-[#1e1f22] py-3 sm:flex"
									>
										<div class="relative w-full">
											<span
												class="absolute top-1/2 left-0 h-7 w-1 -translate-y-1/2 rounded-r-full bg-white"
											></span>
											<img
												src="/DISFLOW_ICO.png"
												alt="DisFlow"
												class="mx-auto size-9 rounded-2xl object-cover"
											/>
										</div>
										<div
											class="grid size-9 place-items-center rounded-full bg-[#313338] text-[10px] font-semibold text-white/55"
										>
											DF
										</div>
										<div class="h-px w-8 shrink-0 rounded-full bg-white/10"></div>
										<div
											class="grid size-9 place-items-center rounded-full bg-[#313338] text-white/40"
										>
											<Plus class="size-4" />
										</div>
									</aside>

									<div class="min-w-0 flex-1">
										<div
											class="flex items-center justify-between border-b border-black/30 px-3 py-2.5"
										>
											<div class="flex min-w-0 items-center gap-1.5">
												<Hash class="size-4 shrink-0 text-[#80848e]" />
												<span
													class="truncate text-[13px] font-semibold text-[#f2f3f5]"
												>
													general
												</span>
											</div>
											<div class="flex shrink-0 items-center gap-2.5 text-[#b5bac1]">
												<Bell class="size-3.5" />
												<Pin class="size-3.5" />
												<Users class="size-3.5" />
												<Search class="size-3.5" />
											</div>
										</div>

										<div class="space-y-4 px-3 py-4">
											<div class="flex gap-2.5">
												<img
													src="/discordpfp.jpg"
													alt=""
													class="size-8 shrink-0 rounded-full object-cover"
												/>
												<div class="min-w-0">
													<p class="flex items-center gap-1.5 text-[12px]">
														<span class="font-medium text-[#f2f3f5]">Retro</span>
														<span class="text-[10px] text-[#949ba4]">
															Today at 12:00
														</span>
													</p>
													<p class="mt-0.5 text-[12px] leading-relaxed text-[#dbdee1]">
														does this thing work?
													</p>
												</div>
											</div>

											<div class="flex gap-2.5">
												<img
													src="/DISFLOW_ICO.png"
													alt=""
													class="size-8 shrink-0 rounded-full object-cover"
												/>
												<div class="min-w-0 flex-1">
													<p class="flex flex-wrap items-center gap-1.5 text-[12px]">
														<span class="font-medium text-[#f2f3f5]">
															DisFlow
														</span>
														<span
															class="rounded bg-[#5865f2] px-1 py-px text-[8px] font-semibold tracking-wide text-white"
														>
															APP
														</span>
														<span class="text-[10px] text-[#949ba4]">
															Today at 12:00
														</span>
													</p>
													<p
														class="mt-0.5 min-h-5 wrap-break-words text-[12px] leading-relaxed text-[#dbdee1]"
													>
														{typed}<span
															aria-hidden="true"
															class="typing-caret ml-px inline-block h-3.5 w-0.5 translate-y-0.5 bg-[#dbdee1] align-baseline"
														></span>
													</p>
												</div>
											</div>
										</div>

										<div class="px-3 pb-3">
											<div
												class="flex items-center gap-2 rounded-md bg-[#383a40] px-2.5 py-2 text-[11px] text-[#6d6f78]"
											>
												<Plus class="size-3.5 shrink-0" />
												<span class="truncate">Message #general</span>
												<Gift class="ml-auto size-3.5 shrink-0" />
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						<div class="hidden flex-1 xl:block" aria-hidden="true">
							<svg
								aria-hidden="true"
								class="h-0.5 w-full overflow-visible"
								viewBox="0 0 100 2"
								preserveAspectRatio="none"
								fill="none"
							>
								<defs>
									<linearGradient
										id="flow-line-b"
										gradientUnits="userSpaceOnUse"
										x1="0"
										y1="0"
										x2="100"
										y2="0"
									>
										<stop offset="0%" stop-color="#f59e0b" />
										<stop offset="100%" stop-color="#eab308" />
									</linearGradient>
								</defs>
								<line
									x1="0"
									y1="1"
									x2="100"
									y2="1"
									stroke="url(#flow-line-b)"
									stroke-width="2"
									stroke-linecap="round"
									vector-effect="non-scaling-stroke"
									class="flow-line"
								/>
							</svg>
						</div>

						<!-- Send Message node -->
						<div
							class="relative z-10 w-full max-w-[16rem] shrink-0 xl:w-56"
						>
							<div
								class="relative rounded-xl opacity-75 shadow-2xl shadow-black/50 backdrop-blur-[2px]"
							>
								<span
									aria-hidden="true"
									class="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rounded-full border-2 border-[#0b0e15] bg-[#eab308]"
								></span>

								<div
									class="rounded-t-xl bg-[#ab6620] px-3 py-2.5"
								>
									<span class="text-[13px] font-semibold text-white">
										Send Message
									</span>
								</div>

								<div class="rounded-b-xl bg-[#2e2213] p-3">
									<div class="space-y-1.5">
										<div class="flex items-center justify-between text-[10px]">
											<span class="text-white/40">Channel</span>
											<span
												class="rounded bg-[#4C8DFF]/15 px-1.5 py-0.5 font-mono text-[#7aa7ff]"
											>
												#general
											</span>
										</div>
									</div>

									<div
										class="mt-2.5 rounded-md bg-[#F29E4C]/10 px-2 py-1.5"
									>
										<p
											class="text-[9px] font-medium tracking-[0.14em] text-white/30"
										>
											Content
										</p>
										<p
											class="mt-1 min-h-5 font-mono text-[11px] leading-5 wrap-break-words text-[#f6c28b]"
										>
											{typed}<span
												aria-hidden="true"
												class="typing-caret ml-px inline-block h-3 w-0.5 translate-y-0.5 bg-[#f6c28b] align-baseline"
											></span>
										</p>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>

		<p class="mt-auto pt-12 text-center text-[11px] text-white/25">
			Your data never leaves your device
		</p>
	</main>
</div>

<style>
	.typing-caret {
		animation: caret-blink 1s steps(1) infinite;
	}

	.flow-line {
		stroke-dasharray: 4 5;
		animation: flow-dash 0.7s linear infinite;
	}

	@keyframes caret-blink {
		0%,
		45% {
			opacity: 1;
		}

		55%,
		100% {
			opacity: 0;
		}
	}

	@keyframes flow-dash {
		to {
			stroke-dashoffset: -9;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.typing-caret,
		.flow-line {
			animation: none;
		}
	}
</style>
