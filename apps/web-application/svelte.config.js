import adapterAuto from "@sveltejs/adapter-auto";
import adapterStatic from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

const desktop = process.env.DISFLOW_DESKTOP === "1";

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
		// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
		// See https://svelte.dev/docs/kit/adapters for more information about adapters.
		adapter: desktop
			? // build a static page on the desktop app
				adapterStatic({
					pages: "build",
					assets: "build",
					fallback: "index.html",
				})
			: adapterAuto(),
		alias: {
			"@/*": "./src/lib/ui/*",
		},
	},
};

export default config;
