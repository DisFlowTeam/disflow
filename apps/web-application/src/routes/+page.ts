import { redirect } from "@sveltejs/kit";
import { isTauriRuntime } from "$lib/desktop/runtime";

// if it is a desktop app, don't show the landing page
// go straight to the bots section
export function load() {
	if (isTauriRuntime()) {
		redirect(307, "/bots");
	}

	return {};
}
