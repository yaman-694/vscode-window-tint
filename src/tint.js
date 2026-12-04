'use strict';

const FOREGROUND = '#e7e7e7';
const INACTIVE_FOREGROUND = '#e7e7e799';

/** The color keys each target sets, given a palette. */
const TARGET_COLORS = {
	titleBar: ({ background }) => ({
		'titleBar.activeBackground': background,
		'titleBar.activeForeground': FOREGROUND,
		'titleBar.inactiveBackground': `${background}cc`,
		'titleBar.inactiveForeground': INACTIVE_FOREGROUND,
	}),
	activityBar: ({ background }) => ({
		'activityBar.background': background,
		'activityBar.foreground': FOREGROUND,
		'activityBar.inactiveForeground': INACTIVE_FOREGROUND,
	}),
	statusBar: ({ background }) => ({
		'statusBar.background': background,
		'statusBar.foreground': FOREGROUND,
	}),
};

/** The edge each target's accent line is drawn on. */
const BORDER_KEYS = {
	titleBar: 'titleBar.border',
	activityBar: 'activityBar.border',
	statusBar: 'statusBar.border',
};

/** Every key this extension may write, so it can remove exactly its own. */
const OWNED_KEYS = new Set([
	...Object.values(TARGET_COLORS).flatMap((build) => Object.keys(build({ background: '' }))),
	...Object.values(BORDER_KEYS),
]);

/**
 * @param {string} target
 * @returns {boolean}
 */
function isKnownTarget(target) {
	return Object.hasOwn(TARGET_COLORS, target);
}

/**
 * @param {string} target
 * @param {{background: string, accent: string}} palette
 * @param {boolean} accentBorder
 * @returns {Record<string, string>}
 */
function colorsForTarget(target, palette, accentBorder) {
	const border = accentBorder ? { [BORDER_KEYS[target]]: palette.accent } : {};
	return { ...TARGET_COLORS[target](palette), ...border };
}

/**
 * The workbench.colorCustomizations entries for a palette.
 *
 * @param {{background: string, accent: string}} palette
 * @param {{targets: string[], accentBorder: boolean}} options
 * @returns {Record<string, string>}
 */
function buildColors(palette, { targets, accentBorder }) {
	return Object.assign(
		{},
		...targets.filter(isKnownTarget).map((target) => colorsForTarget(target, palette, accentBorder)),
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
 * @param {Record<string, string> | undefined} a
 * @param {Record<string, string> | undefined} b
 * @returns {boolean}
 */
function sameColors(a, b) {
	return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
}

/**
 * @param {Record<string, string> | undefined} object
 * @returns {Array<[string, string]>}
 */
function sortKeys(object) {
	return Object.entries(object ?? {}).sort(([a], [b]) => a.localeCompare(b));
}

module.exports = { buildColors, mergeColors, withoutOwnedColors, sameColors, OWNED_KEYS };
