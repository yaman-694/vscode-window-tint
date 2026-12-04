'use strict';

const MAX_INCLUDE_DEPTH = 8;

/**
 * Resolves a color theme file's `colors`, following its `include` chain the way
 * VS Code does: the included (parent) theme first, then the file's own colors on top.
 *
 * @param {(location: string) => Promise<object>} readTheme loads and parses one theme file
 * @param {(from: string, relative: string) => string} resolvePath resolves an include relative to a theme file
 * @param {string} location the theme file to start from
 * @param {number} [depth]
 * @returns {Promise<Record<string, string>>}
 */
async function resolveThemeColors(readTheme, resolvePath, location, depth = 0) {
	const theme = await readTheme(location);
	const own = theme?.colors ?? {};
	if (!theme?.include || depth >= MAX_INCLUDE_DEPTH) {
		return own;
	}
	const parent = await resolveThemeColors(readTheme, resolvePath, resolvePath(location, theme.include), depth + 1);
	return { ...parent, ...own };
}

module.exports = { resolveThemeColors };
