/**
 * Shared UI state for the global app chrome.
 *
 * The navbar lives in the root layout while the sidebar lives further down the
 * tree, so they cannot share Svelte context. This tiny reactive store lets the
 * editor sidebar communicate that it has collapsed so the root layout can hide
 * the navbar and hand the freed space back to the content.
 */
export const chrome = $state({
	desktop: false,
	navbarHidden: false,
});

export function isNavbarCollapsed(): boolean {
	return chrome.desktop || chrome.navbarHidden;
}
