import { isTauriRuntime } from "$lib/desktop/runtime";

export interface BotInfo {
	username: string;
	id: string;
	avatar?: string;
	bot?: boolean;
}

export interface BotInfoResult {
	ok: boolean;
	status: number;
	info?: BotInfo;
}

/**
 * Get the information of the Discord bot. When on desktop mode, we do not need
 * a server to fetch Discord bot info.
 */
export async function fetchBotInfo(token: string): Promise<BotInfoResult> {
	if (isTauriRuntime()) {
		const { fetch } = await import("@tauri-apps/plugin-http");

		const response = await fetch("https://discord.com/api/v10/users/@me", {
			headers: {
				Authorization: `Bot ${token}`,
			},
		});

		if (!response.ok) return { ok: false, status: response.status };

		const user = (await response.json()) as {
			id: string;
			username: string;
			avatar?: string | null;
			bot?: boolean;
		};

		return {
			ok: true,
			status: response.status,
			info: {
				id: user.id,
				username: user.username,
				avatar: user.avatar
					? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
					: undefined,
				bot: user.bot,
			},
		};
	}

	const response = await fetch("/api/bot/info", {
		headers: {
			"X-Discord-Token": token,
		},
	});

	if (!response.ok) return { ok: false, status: response.status };

	return {
		ok: true,
		status: response.status,
		info: (await response.json()) as BotInfo,
	};
}
