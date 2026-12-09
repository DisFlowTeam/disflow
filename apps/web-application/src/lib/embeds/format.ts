/** Discord's short message timestamp, e.g. "9:41 AM". */
export function formatMessageTime(date: Date) {
	return new Intl.DateTimeFormat(undefined, {
		hour: "numeric",
		minute: "2-digit",
	}).format(date);
}

function relativeTime(date: Date, now: number) {
	const difference = date.getTime() - now;
	const absolute = Math.abs(difference);
	const units: [Intl.RelativeTimeFormatUnit, number][] = [
		["year", 31_536_000_000],
		["month", 2_592_000_000],
		["week", 604_800_000],
		["day", 86_400_000],
		["hour", 3_600_000],
		["minute", 60_000],
		["second", 1000],
	];

	const formatter = new Intl.RelativeTimeFormat(undefined, {
		numeric: "auto",
	});

	for (const [unit, milliseconds] of units) {
		if (absolute >= milliseconds || unit === "second") {
			return formatter.format(Math.round(difference / milliseconds), unit);
		}
	}

	return formatter.format(0, "second");
}

export function formatDiscordTimestamp(
	timestamp: string,
	format = "f",
	now = Date.now(),
) {
	const seconds = Number(timestamp);

	if (!Number.isFinite(seconds)) return timestamp;

	const date = new Date(seconds * 1000);

	if (Number.isNaN(date.getTime())) return timestamp;

	switch (format) {
		case "t":
			return new Intl.DateTimeFormat(undefined, {
				hour: "numeric",
				minute: "2-digit",
			}).format(date);
		case "T":
			return new Intl.DateTimeFormat(undefined, {
				hour: "numeric",
				minute: "2-digit",
				second: "2-digit",
			}).format(date);
		case "d":
			return new Intl.DateTimeFormat(undefined, {
				year: "numeric",
				month: "2-digit",
				day: "2-digit",
			}).format(date);
		case "D":
			return new Intl.DateTimeFormat(undefined, {
				year: "numeric",
				month: "long",
				day: "numeric",
			}).format(date);
		case "R":
			return relativeTime(date, now);
		case "F":
			return new Intl.DateTimeFormat(undefined, {
				weekday: "long",
				year: "numeric",
				month: "long",
				day: "numeric",
				hour: "numeric",
				minute: "2-digit",
			}).format(date);
		default:
			return new Intl.DateTimeFormat(undefined, {
				year: "numeric",
				month: "long",
				day: "numeric",
				hour: "numeric",
				minute: "2-digit",
			}).format(date);
	}
}
