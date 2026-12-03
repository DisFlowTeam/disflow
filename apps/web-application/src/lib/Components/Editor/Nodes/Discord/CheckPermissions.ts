import {
	type BaseGenerator,
	BaseNode,
	FlowIOTypes,
} from "@disflow-team/code-gen";
import { NodeCategoryColor } from "../Colors";

const TARGETS = ["Member", "Member in channel"] as const;
const MATCHES = ["All", "Any"] as const;

/**
 * discord.js `PermissionFlagsBits` keys.
 *
 * Kept in sync with discord.js 14 so typos can be reported while editing the
 * graph instead of failing at runtime with an undefined permission flag.
 */
const PERMISSIONS = [
	"CreateInstantInvite",
	"KickMembers",
	"BanMembers",
	"Administrator",
	"ManageChannels",
	"ManageGuild",
	"AddReactions",
	"ViewAuditLog",
	"PrioritySpeaker",
	"Stream",
	"ViewChannel",
	"SendMessages",
	"SendTTSMessages",
	"ManageMessages",
	"EmbedLinks",
	"AttachFiles",
	"ReadMessageHistory",
	"MentionEveryone",
	"UseExternalEmojis",
	"ViewGuildInsights",
	"Connect",
	"Speak",
	"MuteMembers",
	"DeafenMembers",
	"MoveMembers",
	"UseVAD",
	"ChangeNickname",
	"ManageNicknames",
	"ManageRoles",
	"ManageWebhooks",
	"ManageEmojisAndStickers",
	"ManageGuildExpressions",
	"UseApplicationCommands",
	"RequestToSpeak",
	"ManageEvents",
	"ManageThreads",
	"CreatePublicThreads",
	"CreatePrivateThreads",
	"UseExternalStickers",
	"SendMessagesInThreads",
	"UseEmbeddedActivities",
	"ModerateMembers",
	"ViewCreatorMonetizationAnalytics",
	"UseSoundboard",
	"CreateGuildExpressions",
	"CreateEvents",
	"UseExternalSounds",
	"SendVoiceMessages",
	"SetVoiceChannelStatus",
	"SendPolls",
	"UseExternalApps",
	"PinMessages",
	"BypassSlowmode",
] as const;

const PERMISSION_BY_LOWER = new Map(
	PERMISSIONS.map((permission) => [permission.toLowerCase(), permission]),
);

/**
 * Checks whether a member has a set of permissions.
 *
 * By default discord.js resolves permissions guild-wide. Selecting
 * "Member in channel" uses `channel.permissionsFor(member)`, which applies
 * channel overwrites and is what moderation checks usually need.
 */
export class CheckPermissions extends BaseNode {
	static title = "Check Permissions";
	static category = "Discord";
	static noFlows = true;

	protected onBuild(): void {
		this.setNodeColor(NodeCategoryColor.Discord);

		this.addInput("Member", FlowIOTypes.Object);
		this.addInput("Channel", FlowIOTypes.Object);

		this.addProperty("permissions", "ManageGuild", FlowIOTypes.String);
		this.addWidget(
			"text",
			"Permissions",
			"ManageGuild",
			(value: string) => {
				this.properties.permissions = value;
			},
			{ property: "permissions" },
		);

		this.addProperty("target", "Member", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Check",
			"Member",
			(value: string) => {
				this.properties.target = value;
			},
			{ property: "target", values: [...TARGETS] },
		);

		this.addProperty("match", "All", FlowIOTypes.String);
		this.addWidget(
			"combo",
			"Require",
			"All",
			(value: string) => {
				this.properties.match = value;
			},
			{ property: "match", values: [...MATCHES] },
		);

		this.addOutput("Result", FlowIOTypes.Boolean);
	}

	nodeToCode(generator: BaseGenerator): string {
		if (this.inputs[0].link == null) {
			return "// Connect a member to Check Permissions.";
		}

		const requested = String(this.properties.permissions ?? "")
			.split(",")
			.map((permission) => permission.trim())
			.filter(Boolean);

		if (requested.length === 0) {
			return "// Select at least one permission for Check Permissions.";
		}

		const permissions: string[] = [];
		const unknown: string[] = [];

		for (const permission of requested) {
			const canonical = PERMISSION_BY_LOWER.get(permission.toLowerCase());

			if (canonical) permissions.push(canonical);
			else unknown.push(permission);
		}

		if (unknown.length > 0) {
			return `// Unknown permission(s): ${unknown.join(", ")}. Use discord.js PermissionFlagsBits names.`;
		}

		const inChannel = this.properties.target === "Member in channel";

		if (inChannel && this.inputs[1].link == null) {
			return "// Connect a channel to Check Permissions when checking channel permissions.";
		}

		const member = generator.valueToCode(this, 0);
		const flags = permissions.map(
			(permission) => `DisFlowDJS.PermissionFlagsBits.${permission}`,
		);

		if (inChannel) {
			const channel = generator.valueToCode(this, 1);

			if (this.properties.match === "Any") {
				return `((disflowPermissions) => [${flags.join(", ")}].some((permission) => disflowPermissions?.has(permission) ?? false))(${channel}.permissionsFor(${member}))`;
			}

			return `(${channel}.permissionsFor(${member})?.has([${flags.join(", ")}]) ?? false)`;
		}

		if (this.properties.match === "Any") {
			return `[${flags.join(", ")}].some((permission) => ${member}.permissions.has(permission))`;
		}

		return `${member}.permissions.has([${flags.join(", ")}])`;
	}
}
