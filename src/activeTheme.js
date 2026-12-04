'use strict';

const vscode = require('vscode');
const jsonc = require('jsonc-parser');
const { resolveThemeColors } = require('./themeColors');

/** VS Code theme kinds mapped onto the two tint styles. */
const KIND_BY_THEME_KIND = {
	[vscode.ColorThemeKind.Light]: 'light',
	[vscode.ColorThemeKind.HighContrastLight]: 'light',
	[vscode.ColorThemeKind.Dark]: 'dark',
	[vscode.ColorThemeKind.HighContrast]: 'dark',
};

/** The setting that names the theme in use when VS Code follows the OS appearance. */
const PREFERRED_THEME_SETTING = {
	light: 'preferredLightColorTheme',
	dark: 'preferredDarkColorTheme',
};

/**
 * @returns {'dark' | 'light'}
 */
function activeKind() {
	return KIND_BY_THEME_KIND[vscode.window.activeColorTheme.kind] ?? 'dark';
}

/**
 * The name of the theme VS Code is showing right now.
 *
 * @param {'dark' | 'light'} kind
 * @returns {string | undefined}
 */
function activeThemeName(kind) {
	const workbench = vscode.workspace.getConfiguration('workbench');
	const followsOs = vscode.workspace.getConfiguration('window').get('autoDetectColorScheme', false);
	return followsOs ? workbench.get(PREFERRED_THEME_SETTING[kind]) : workbench.get('colorTheme');
}

/**
 * @param {{id?: string, label?: string}} contribution
 * @param {string} name
 * @returns {boolean}
 */
function isNamedTheme(contribution, name) {
	return contribution.id === name || contribution.label === name;
}

/**
 * Finds the file of the theme with this name among all installed extensions.
 *
 * @param {string | undefined} name
 * @returns {vscode.Uri | undefined}
 */
function findThemeFile(name) {
	for (const extension of vscode.extensions.all) {
		const themes = extension.packageJSON?.contributes?.themes ?? [];
		const match = themes.find((contribution) => isNamedTheme(contribution, name));
		if (match) {
			return vscode.Uri.joinPath(extension.extensionUri, match.path);
		}
	}
	return undefined;
}

/**
 * @param {string} location
 * @returns {Promise<object>}
 */
async function readTheme(location) {
	const bytes = await vscode.workspace.fs.readFile(vscode.Uri.parse(location));
	return jsonc.parse(new TextDecoder().decode(bytes), [], { allowTrailingComma: true });
}

/**
 * @param {string} from
 * @param {string} relative
 * @returns {string}
 */
function resolveInclude(from, relative) {
	return vscode.Uri.joinPath(vscode.Uri.parse(from), '..', relative).toString();
}

/**
 * @param {vscode.Uri | undefined} file
 * @returns {Promise<Record<string, string>>}
 */
async function colorsOf(file) {
	if (!file) {
		return {};
	}
	try {
		return await resolveThemeColors(readTheme, resolveInclude, file.toString());
	} catch {
		return {};
	}
}

/**
 * The active theme's kind and its own (un-customized) workbench colors.
 *
 * @returns {Promise<{kind: 'dark' | 'light', colors: Record<string, string>}>}
 */
async function loadActiveTheme() {
	const kind = activeKind();
	const colors = await colorsOf(findThemeFile(activeThemeName(kind)));
	return { kind, colors };
}

module.exports = { loadActiveTheme };
