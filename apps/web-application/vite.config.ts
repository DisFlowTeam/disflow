import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

// ensure that nodepod loads correctly
function nodepodSideEffects(): Plugin {
	return {
		name: "disflow:nodepod-side-effects",
		enforce: "pre",
		transform(code, id) {
			if (!id.includes("/node_modules/@r1ck404/nodepod/")) return null;

			return { code, map: null, moduleSideEffects: true };
		},
	};
}

export default defineConfig({
	plugins: [nodepodSideEffects(), sveltekit(), tailwindcss()],
	optimizeDeps: {
		exclude: ["@r1ck404/nodepod"],
	},
	ssr: {
		noExternal: ["@lucide/svelte"],
	},
});
