export interface RunnerFailureNode {
	id: string;
	label: string;
}

export interface RunnerFailure {
	scope: "main" | "event" | "command";
	name?: string;
	file: string;
	node: RunnerFailureNode | null;
	value: RunnerFailureNode | null;
}

export type TraceStream = "stdout" | "stderr";

export const TRACE_MARKER = "[disflow:trace:node] ";

function isFailureNode(value: unknown): value is RunnerFailureNode {
	const node = value as Partial<RunnerFailureNode> | null;

	return (
		!!node && typeof node.id === "string" && typeof node.label === "string"
	);
}

export function parseTraceFailure(line: string): RunnerFailure | null {
	const start = line.indexOf(TRACE_MARKER);

	if (start === -1) return null;

	try {
		const data = JSON.parse(
			line.slice(start + TRACE_MARKER.length).trim(),
		) as Partial<RunnerFailure>;

		if (
			(data.scope !== "main" &&
				data.scope !== "event" &&
				data.scope !== "command") ||
			typeof data.file !== "string"
		) {
			return null;
		}

		const node = isFailureNode(data.node) ? data.node : null;
		const value = isFailureNode(data.value) ? data.value : null;

		if (!node && !value) return null;

		return {
			scope: data.scope,
			name: typeof data.name === "string" ? data.name : undefined,
			file: data.file,
			node,
			value,
		};
	} catch {
		return null;
	}
}

/**
 * Length of a trailing fragment that could still become the trace marker.
 * Lets the output filter hold back a split line without delaying normal output.
 */
function trailingMarkerLength(text: string) {
	const max = Math.min(text.length, TRACE_MARKER.length - 1);

	for (let length = max; length > 0; length -= 1) {
		if (text.endsWith(TRACE_MARKER.slice(0, length))) return length;
	}

	return 0;
}

export interface TraceFilterResult {
	visible: string;
	failure: RunnerFailure | null;
}

/**
 * Strip trace marker lines from a stream chunk while passing everything else
 * through. Partial markers are buffered per stream so a split chunk is still
 * recognised, and ordinary output keeps streaming without waiting for newlines.
 */
export function filterTraceOutput(
	buffers: Record<TraceStream, string>,
	stream: TraceStream,
	chunk: string,
): TraceFilterResult {
	let text = buffers[stream] + chunk;
	buffers[stream] = "";

	let visible = "";
	let failure: RunnerFailure | null = null;

	while (text.length > 0) {
		const start = text.indexOf(TRACE_MARKER);

		if (start === -1) break;

		visible += text.slice(0, start);

		const end = text.indexOf("\n", start);

		if (end === -1) {
			buffers[stream] = text.slice(start);
			return { visible, failure };
		}

		const line = text.slice(start, end);
		const parsed = parseTraceFailure(line);

		if (parsed) failure = parsed;
		else visible += `${line}\n`;

		text = text.slice(end + 1);
	}

	const partial = trailingMarkerLength(text);

	if (partial > 0) {
		buffers[stream] = text.slice(text.length - partial);
		text = text.slice(0, text.length - partial);
	}

	return { visible: visible + text, failure };
}
