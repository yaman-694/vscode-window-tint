'use strict';

const { mixHex } = require('./color');

/** Used when a theme defines none of a key's fallbacks. */
const KIND_DEFAULTS = { dark: '#1e1e1e', light: '#f3f3f3' };

/** Where to look for a key's base color when the theme does not set it. */
const FALLBACKS = {
	'titleBar.activeBackground': [],
	'titleBar.inactiveBackground': ['titleBar.activeBackground'],
	'activityBar.background': ['sideBar.background'],
	'statusBar.background': [],
};

/** Opacity of the edge accent line, so it reads as glass rather than paint. */
const BORDER_ALPHA = 'b3';

/**
 * Each target's background keys (with how strongly each one is tinted, relative
 * to the intensity setting) and the edge its accent line is drawn on.
 */
const TARGETS = {
	titleBar: { backgrounds: { 'titleBar.activeBackground': 1, 'titleBar.inactiveBackground': 0.6 }, border: 'titleBar.border' },
	activityBar: { backgrounds: { 'activityBar.background': 1 }, border: 'activityBar.border' },
	statusBar: { backgrounds: { 'statusBar.background': 1 }, border: 'statusBar.border' },
};

/** Keys older versions wrote; still removed so an upgrade leaves nothing behind. */
const LEGACY_KEYS = [
	'titleBar.activeForeground', 'titleBar.inactiveForeground',
	'activityBar.foreground', 'activityBar.inactiveForeground',
	'statusBar.foreground',
];

/** Every key this extension may write, so it can remove exactly its own. */
const OWNED_KEYS = new Set([
	...Object.values(TARGETS).flatMap((target) => [...Object.keys(target.backgrounds), target.border]),
	...LEGACY_KEYS,
]);

/**
 * The theme's own color for a key, following VS Code-like fallbacks.
 *
 * @param {{kind: 'dark' | 'light', colors: Record<string, string>}} theme
 * @param {string} key
 * @returns {string}
 */
function baseColor(theme, key) {
	const candidates = [key, ...FALLBACKS[key], 'editor.background'];
	const found = candidates.map((candidate) => theme.colors[candidate]).find(Boolean);
	return found ?? KIND_DEFAULTS[theme.kind];
}

/**
 * @param {string} target
 * @returns {boolean}
 */
function isKnownTarget(target) {
	return Object.hasOwn(TARGETS, target);
}

/**
 * @param {string} target
 * @param {object} theme
 * @param {{tint: string, accent: string}} palette
 * @param {{intensity: number, accentBorder: boolean}} options
 * @returns {Record<string, string>}
 */
function colorsForTarget(target, theme, palette, { intensity, accentBorder }) {
	const { backgrounds, border } = TARGETS[target];
	const tinted = Object.fromEntries(
		Object.entries(backgrounds).map(([key, weight]) => [key, mixHex(baseColor(theme, key), palette.tint, (intensity / 100) * weight)]),
	);
	const edge = accentBorder ? { [border]: `${palette.accent}${BORDER_ALPHA}` } : {};
	return { ...tinted, ...edge };
}

/**
 * The workbench.colorCustomizations entries that lay the tint over the theme.
 *
 * @param {{kind: 'dark' | 'light', colors: Record<string, string>}} theme
 * @param {{tint: string, accent: string}} palette
 * @param {{targets: string[], intensity: number, accentBorder: boolean}} options
 * @returns {Record<string, string>}
 */
function buildColors(theme, palette, options) {
	return Object.assign(
		{},
		...options.targets.filter(isKnownTarget).map((target) => colorsForTarget(target, theme, palette, options)),
	);
}

/**
 * The given customizations without any key this extension owns.
 *
 * @param {Record<string, string> | undefined} existing
 * @returns {Record<string, string>}
 */
function withoutOwnedColors(existing) {
	return Object.fromEntries(
		Object.entries(existing ?? {}).filter(([key]) => !OWNED_KEYS.has(key)),
	);
}

/**
 * The user's own customizations with this extension's tint laid over them.
 *
 * @param {Record<string, string> | undefined} existing
 * @param {Record<string, string>} tint
 * @returns {Record<string, string>}
 */
function mergeColors(existing, tint) {
	return { ...withoutOwnedColors(existing), ...tint };
}

/**
 * @param {Record<string, string> | undefined} object
 * @returns {Array<[string, string]>}
 */
function sortedEntries(object) {
	return Object.entries(object ?? {}).sort(([a], [b]) => a.localeCompare(b));
}

/**
 * @param {Record<string, string> | undefined} a
 * @param {Record<string, string> | undefined} b
 * @returns {boolean}
 */
function sameColors(a, b) {
	return JSON.stringify(sortedEntries(a)) === JSON.stringify(sortedEntries(b));
}

module.exports = { baseColor, buildColors, mergeColors, withoutOwnedColors, sameColors, OWNED_KEYS };
