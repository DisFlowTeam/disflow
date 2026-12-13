/**
 * Builds the web application as a fully static SPA for the Tauri desktop shell.
 *
 * `DISFLOW_DESKTOP` must be set before Vite loads `svelte.config.js`, which is
 * why this wrapper exists instead of an inline environment variable (that is
 * not portable across shells).
 */
import { build } from "vite";

process.env.DISFLOW_DESKTOP = "1";

await build();
