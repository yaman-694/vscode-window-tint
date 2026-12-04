'use strict';

const vscode = require('vscode');
const { hueFor, paletteFor } = require('./src/color');
const { buildColors, mergeColors, withoutOwnedColors, sameColors } = require('./src/tint');

const HUE_KEY = 'windowTint.hue';
const CLEARED_KEY = 'windowTint.cleared';
const COLOR_SECTION = 'workbench';
const COLOR_SETTING = 'colorCustomizations';

/**
 * A stable identity for the open workspace, or undefined for an empty window.
 *
 * @returns {string | undefined}
 */
function workspaceSeed() {
	const file = vscode.workspace.workspaceFile;
	if (file) {
		return file.toString();
	}
	return vscode.workspace.workspaceFolders?.[0]?.uri.toString();
}

/**
 * @returns {vscode.WorkspaceConfiguration}
 */
function tintSettings() {
	return vscode.workspace.getConfiguration('windowTint');
}

/**
 * The hue this window uses: one picked by the user, or one derived from its path.
 *
 * @param {vscode.ExtensionContext} context
 * @param {string} seed
 * @returns {number}
 */
function currentHue(context, seed) {
	return context.workspaceState.get(HUE_KEY) ?? hueFor(seed);
}

/**
 * @param {number} hue
 * @returns {Record<string, string>}
 */
function tintColors(hue) {
	const settings = tintSettings();
	const palette = paletteFor(hue, {
		saturation: settings.get('saturation', 30),
		lightness: settings.get('lightness', 15),
	});
	return buildColors(palette, {
		targets: settings.get('targets', ['titleBar', 'activityBar', 'statusBar']),
		accentBorder: settings.get('accentBorder', true),
	});
}

/**
 * The colorCustomizations stored in this workspace's own settings.
 *
 * @returns {Record<string, string> | undefined}
 */
function workspaceColors() {
	return vscode.workspace.getConfiguration(COLOR_SECTION).inspect(COLOR_SETTING)?.workspaceValue;
}

/**
 * Writes workspace colorCustomizations, skipping the write when nothing changes.
 *
 * @param {Record<string, string>} next
 * @returns {Promise<void>}
 */
async function writeWorkspaceColors(next) {
	const current = workspaceColors();
	if (sameColors(current, next)) {
		return;
	}
	const value = Object.keys(next).length > 0 ? next : undefined;
	await vscode.workspace
		.getConfiguration(COLOR_SECTION)
		.update(COLOR_SETTING, value, vscode.ConfigurationTarget.Workspace);
}

/**
 * @param {vscode.ExtensionContext} context
 * @returns {Promise<void>}
 */
async function applyTint(context) {
	const seed = workspaceSeed();
	if (!seed) {
		return;
	}
	const tint = tintColors(currentHue(context, seed));
	await writeWorkspaceColors(mergeColors(workspaceColors(), tint));
}

/**
 * @param {vscode.ExtensionContext} context
 * @returns {boolean}
 */
function shouldTintAutomatically(context) {
	return tintSettings().get('automatic', true) && !context.workspaceState.get(CLEARED_KEY, false);
}

/**
 * @returns {boolean}
 */
function hasWorkspace() {
	return workspaceSeed() !== undefined;
}

/**
 * @param {vscode.ExtensionContext} context
 * @returns {Promise<void>}
 */
async function applyCommand(context) {
	if (!hasWorkspace()) {
		vscode.window.showInformationMessage('Window Tint needs an open folder or workspace.');
		return;
	}
	await context.workspaceState.update(CLEARED_KEY, false);
	await applyTint(context);
}

/**
 * @param {vscode.ExtensionContext} context
 * @returns {Promise<void>}
 */
async function shuffleCommand(context) {
	await context.workspaceState.update(HUE_KEY, Math.floor(Math.random() * 360));
	await applyCommand(context);
}

/**
 * @param {vscode.ExtensionContext} context
 * @returns {Promise<void>}
 */
async function clearCommand(context) {
	if (!hasWorkspace()) {
		return;
	}
	await context.workspaceState.update(CLEARED_KEY, true);
	await writeWorkspaceColors(withoutOwnedColors(workspaceColors()));
}

/**
 * Re-tints when the user changes a Window Tint setting.
 *
 * @param {vscode.ExtensionContext} context
 * @param {vscode.ConfigurationChangeEvent} event
 */
function onSettingsChanged(context, event) {
	if (event.affectsConfiguration('windowTint') && shouldTintAutomatically(context)) {
		applyTint(context);
	}
}

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
	context.subscriptions.push(
		vscode.commands.registerCommand('windowTint.apply', () => applyCommand(context)),
		vscode.commands.registerCommand('windowTint.shuffle', () => shuffleCommand(context)),
		vscode.commands.registerCommand('windowTint.clear', () => clearCommand(context)),
		vscode.workspace.onDidChangeConfiguration((event) => onSettingsChanged(context, event)),
	);
	if (shouldTintAutomatically(context)) {
		applyTint(context);
	}
}

function deactivate() {}

module.exports = { activate, deactivate };
