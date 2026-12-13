import { Application } from "@disflow-team/local-data";
import { SudoMode } from "@disflow-team/utils";
import {
	createBrowserHost,
	Nodepod,
	type NodepodProcess,
	type NodepodTerminal,
	setRuntimeHost,
} from "@r1ck404/nodepod";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { generateBotProject } from "$lib/codegen/exportBot";
import {
	installTauriFetchBridge,
	WORKER_FETCH_BRIDGE_SOURCE,
} from "$lib/runner/fetchBridge";
import { filterTraceOutput, type RunnerFailure } from "$lib/runner/traceOutput";
import { UNDICI_SHIM_SOURCE } from "$lib/runner/undiciShim";
import { WORKER_WS_SHIM_SOURCE } from "$lib/runner/workerRuntime";

export type {
	RunnerFailure,
	RunnerFailureNode,
} from "$lib/runner/traceOutput";

export type RunnerStatus =
	| "booting"
	| "ready"
	| "installing"
	| "running"
	| "stopped"
	| "error";

export interface RunnerEvents {
	onStatus(status: RunnerStatus): void;
	/** `null` when a new run starts and the previous failure is cleared. */
	onFailure?(failure: RunnerFailure | null): void;
}

const PROJECT_ROOT = "/home/disflow/bot";

const PROMPT = (cwd: string) => `\x1b[38;5;111m${cwd}\x1b[0m $ `;

export class BotRunner {
	private pod: Nodepod | null = null;
	private terminal: NodepodTerminal | null = null;
	private observer: ResizeObserver | null = null;
	private process: NodepodProcess | null = null;
	private installer: NodepodProcess | null = null;
	private installedPackageJson: string | null = null;
	private disposed = false;
	private status: RunnerStatus = "booting";
	private failure: RunnerFailure | null = null;
	private traceBuffers: Record<"stdout" | "stderr", string> = {
		stdout: "",
		stderr: "",
	};

	constructor(private readonly events: RunnerEvents) {}

	get currentStatus() {
		return this.status;
	}

	get busy() {
		return (
			this.status === "booting" ||
			this.status === "installing" ||
			this.status === "running"
		);
	}

	private setStatus(status: RunnerStatus) {
		this.status = status;
		this.events.onStatus(status);
	}

	async attach(container: HTMLElement): Promise<void> {
		if (this.pod) return;

		this.setStatus("booting");

		try {
			// CORS code
			await installTauriFetchBridge();

			setRuntimeHost(createBrowserHost());

			const pod = await Nodepod.boot({
				files: {
					[`${PROJECT_ROOT}/.keep`]: "",
				},
				workdir: PROJECT_ROOT,
				env: {
					HOME: PROJECT_ROOT,
					NODE_ENV: "test",
				},
				headless: false,
				serviceWorker: false,
				watermark: false,
				enableSnapshotCache: true,
				allowedFetchDomains: null,
			});

			if (this.disposed) {
				await pod.teardown();
				return;
			}

			this.pod = pod;

			const terminal = pod.createTerminal({
				Terminal,
				FitAddon,
				fontSize: 13,
				fontFamily:
					'"JetBrains Mono", "Fira Code", "SFMono-Regular", Menlo, Consolas, monospace',
				theme: {
					background: "#09090b",
					foreground: "#e4e4e7",
					cursor: "#60a5fa",
					selectionBackground: "#1d4ed866",
					black: "#18181b",
					red: "#f87171",
					green: "#4ade80",
					yellow: "#facc15",
					blue: "#60a5fa",
					magenta: "#c084fc",
					cyan: "#22d3ee",
					white: "#e4e4e7",
					brightBlack: "#52525b",
					brightRed: "#fca5a5",
					brightGreen: "#86efac",
					brightYellow: "#fde68a",
					brightBlue: "#93c5fd",
					brightMagenta: "#d8b4fe",
					brightCyan: "#67e8f9",
					brightWhite: "#fafafa",
				},
				prompt: PROMPT,
			});

			terminal.attach(container);
			this.terminal = terminal;

			this.observer = new ResizeObserver(() => {
				try {
					terminal.fit();
				} catch {
					// no-op the terminal may already be detached.
				}
			});
			this.observer.observe(container);

			this.say("Virtual Node.js environment ready.");
			this.say('Press "Run" to start this bot in testing mode.');

			this.setStatus("ready");
		} catch (cause) {
			this.setStatus("error");
			this.write(
				`\r\n\x1b[31mFailed to start the virtual environment: ${
					cause instanceof Error ? cause.message : String(cause)
				}\x1b[0m\r\n`,
			);
			throw cause;
		}
	}

	private write(text: string, error = false) {
		if (!this.terminal) return;

		const normalized = text.replace(/\r?\n/g, "\r\n");

		this.terminal.write(error ? `\x1b[31m${normalized}\x1b[0m` : normalized);
	}

	private say(text: string) {
		this.write(`\r\n\x1b[36m[disflow]\x1b[0m ${text}`);
	}

	private setFailure(failure: RunnerFailure | null) {
		if (
			failure &&
			this.failure &&
			failure.scope === this.failure.scope &&
			failure.name === this.failure.name &&
			failure.file === this.failure.file &&
			failure.node?.id === this.failure.node?.id &&
			failure.value?.id === this.failure.value?.id
		) {
			return;
		}

		this.failure = failure;
		this.events.onFailure?.(failure);
	}

	private handleProcessOutput(chunk: string, error: boolean) {
		if (!this.terminal) return;

		const result = filterTraceOutput(
			this.traceBuffers,
			error ? "stderr" : "stdout",
			chunk,
		);

		if (result.failure) this.setFailure(result.failure);
		if (result.visible) this.write(result.visible, error);
	}

	private flushTraceOutput() {
		for (const stream of ["stdout", "stderr"] as const) {
			if (!this.traceBuffers[stream]) continue;

			const result = filterTraceOutput(this.traceBuffers, stream, "\n");

			if (result.failure) this.setFailure(result.failure);
			if (result.visible) this.write(result.visible, stream === "stderr");
		}
	}

	private async writeProject(files: Record<string, string>) {
		if (!this.pod) throw new Error("The virtual environment is not running.");

		for (const [path, content] of Object.entries(files)) {
			const directory = path.slice(0, path.lastIndexOf("/"));

			if (directory) {
				await this.pod.fs.mkdir(directory, { recursive: true });
			}

			await this.pod.fs.writeFile(path, content);
		}
	}

	private buildProjectFiles(
		projectFiles: Record<string, string>,
		env: Record<string, string>,
	) {
		const files: Record<string, string> = {};

		for (const [path, content] of Object.entries(projectFiles)) {
			if (path === "README.md" || path === ".env.example") continue;

			files[`${PROJECT_ROOT}/${path}`] = content;
		}

		files[`${PROJECT_ROOT}/disflow-runtime.js`] =
			`${WORKER_FETCH_BRIDGE_SOURCE}\n${WORKER_WS_SHIM_SOURCE}`;
		files[`${PROJECT_ROOT}/index.js`] =
			`import "./disflow-runtime.js";\n\n${projectFiles["index.js"]}`;

		files[`${PROJECT_ROOT}/.env`] = `${Object.entries(env)
			.map(([key, value]) => `${key}=${JSON.stringify(value)}`)
			.join("\n")}\n`;

		return files;
	}

	async run(app: Application): Promise<void> {
		if (this.busy && this.status !== "ready") {
			throw new Error("The bot is already running.");
		}

		if (!this.pod || !this.terminal) {
			throw new Error("The virtual environment is not ready yet.");
		}

		if (!SudoMode.isSudo()) {
			throw new Error("Enter your passcode before running the bot.");
		}

		this.setFailure(null);
		this.traceBuffers = { stdout: "", stderr: "" };

		const token = await Application.decryptString(app.schema.token);

		if (!token) {
			throw new Error(
				"This bot does not have a saved token. Recreate it with a valid token first.",
			);
		}

		const env: Record<string, string> = {};

		for (const [key, encrypted] of app.schema.environment.variables) {
			env[key] = await Application.decryptString(encrypted);
		}

		env.DISCORD_TOKEN = token;

		const project = await generateBotProject(app, { trace: true });
		const files = this.buildProjectFiles(project.files, env);

		await this.writeProject(files);

		const packageJson = files[`${PROJECT_ROOT}/package.json`];

		const hasModules = await this.pod.fs.exists(`${PROJECT_ROOT}/node_modules`);

		if (!hasModules || this.installedPackageJson !== packageJson) {
			await this.install();

			if (this.status === "stopped") return;
		}

		await this.installUndiciShim();

		this.setStatus("running");
		this.say(`Running ${app.name}. Press Stop to end the test run.`);

		let process: NodepodProcess;

		try {
			process = await this.pod.spawn("node", ["index.js"], {
				cwd: PROJECT_ROOT,
				env,
			});
		} catch (cause) {
			this.setStatus("error");
			throw cause;
		}

		this.process = process;

		process.on("output", (chunk) => this.handleProcessOutput(chunk, false));
		process.on("error", (chunk) => this.handleProcessOutput(chunk, true));
		process.on("exit", (code) => {
			this.flushTraceOutput();
			this.process = null;

			if (this.status === "running") {
				this.setStatus(code === 0 ? "ready" : "error");
			}

			this.say(
				code === 0
					? "Bot process exited."
					: `Bot process exited with code ${code}.`,
			);
		});

		await process.completion;
	}

	private async installUndiciShim(): Promise<void> {
		if (!this.pod) return;

		const entries = [
			`${PROJECT_ROOT}/node_modules/undici/index.js`,
			`${PROJECT_ROOT}/node_modules/@discordjs/rest/node_modules/undici/index.js`,
		];

		let patched = false;

		for (const entry of entries) {
			const manifest = entry.replace(/index\.js$/, "package.json");

			if (!(await this.pod.fs.exists(manifest))) continue;

			await this.pod.fs.writeFile(entry, UNDICI_SHIM_SOURCE);
			patched = true;
		}

		if (patched) {
			this.say(
				"Routing discord.js REST requests through the desktop HTTP client.",
			);
		}
	}

	private async install(): Promise<void> {
		if (!this.pod) throw new Error("The virtual environment is not running.");

		this.setStatus("installing");
		this.say("Installing dependencies. The first run can take a minute.");

		const installer = await this.pod.spawn(
			"npm",
			["install", "--no-audit", "--no-fund"],
			{ cwd: PROJECT_ROOT },
		);

		this.installer = installer;

		installer.on("output", (chunk) => this.write(chunk));
		installer.on("error", (chunk) => this.write(chunk, true));

		const result = await installer.completion;

		this.installer = null;

		if (result.exitCode !== 0) {
			if (this.status === "stopped") return;

			this.setStatus("error");
			throw new Error(
				`Installing dependencies failed with code ${result.exitCode}.`,
			);
		}

		const packageJson = await this.pod.fs.readFile(
			`${PROJECT_ROOT}/package.json`,
			"utf-8",
		);

		this.installedPackageJson = packageJson;
	}

	stop(): void {
		this.process?.kill();
		this.installer?.kill();
		this.process = null;
		this.installer = null;

		if (this.status === "running" || this.status === "installing") {
			this.say("Stopped.");
			this.setStatus("stopped");
		}
	}

	async dispose(): Promise<void> {
		this.disposed = true;

		this.stop();
		this.observer?.disconnect();
		this.observer = null;

		this.terminal?.detach();
		this.terminal = null;

		const pod = this.pod;
		this.pod = null;

		try {
			await pod?.teardown();
		} catch {
			// no-op. the pod may already be gone if the window is closing.
		}
	}
}
