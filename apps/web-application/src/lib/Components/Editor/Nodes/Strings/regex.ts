/**
 * Validate a regex built from widget values so obvious mistakes are reported
 * while editing the graph instead of throwing when the bot runs.
 *
 * Returns an error message, or null when the pattern is valid.
 */
export function validateRegex(pattern: string, flags: string): string | null {
	try {
		new RegExp(pattern, flags);
		return null;
	} catch (error) {
		return error instanceof Error ? error.message : String(error);
	}
}
