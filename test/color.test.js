'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hueFor, hslToHex, parseHex, mixHex, glassPalette } = require('../src/color');
const { baseColor, buildColors, mergeColors, withoutOwnedColors, sameColors } = require('../src/tint');
const { resolveThemeColors } = require('../src/themeColors');

const GITHUB_DARK = { kind: 'dark', colors: { 'editor.background': '#24292e', 'titleBar.activeBackground': '#24292e', 'activityBar.background': '#24292e', 'statusBar.background': '#24292e' } };
const LIGHT = { kind: 'light', colors: { 'editor.background': '#ffffff', 'titleBar.activeBackground': '#f6f8fa' } };
const ALL_TARGETS = ['titleBar', 'activityBar', 'statusBar'];

function luminance(hex) {
	const [r, g, b] = parseHex(hex);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('hslToHex converts known colors', () => {
	assert.equal(hslToHex(0, 100, 50), '#ff0000');
	assert.equal(hslToHex(120, 100, 50), '#00ff00');
	assert.equal(hslToHex(240, 100, 50), '#0000ff');
	assert.equal(hslToHex(0, 0, 0), '#000000');
	assert.equal(hslToHex(0, 0, 100), '#ffffff');
});

test('parseHex handles short, long and alpha forms', () => {
	assert.deepEqual(parseHex('#abc'), [170, 187, 204]);
	assert.deepEqual(parseHex('#24292e'), [36, 41, 46]);
	assert.deepEqual(parseHex('#24292e80'), [36, 41, 46]);
	assert.equal(parseHex('red'), undefined);
});

test('mixHex blends like a glass layer', () => {
	assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
	assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
	assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

test('hueFor is stable and in range', () => {
	const seed = 'file:///Users/me/project';
	assert.equal(hueFor(seed), hueFor(seed));
	assert.ok(hueFor(seed) >= 0 && hueFor(seed) < 360);
	assert.notEqual(hueFor('file:///a'), hueFor('file:///b'));
});

test('baseColor follows fallbacks, then the theme kind default', () => {
	assert.equal(baseColor(LIGHT, 'titleBar.inactiveBackground'), '#f6f8fa');
	assert.equal(baseColor(LIGHT, 'statusBar.background'), '#ffffff');
	assert.equal(baseColor({ kind: 'dark', colors: {} }, 'statusBar.background'), '#1e1e1e');
});

test('a dark theme stays dark and a light theme stays light after tinting', () => {
	const options = { targets: ALL_TARGETS, intensity: 22, accentBorder: false };
	const dark = buildColors(GITHUB_DARK, glassPalette(210, 'dark'), options);
	const light = buildColors(LIGHT, glassPalette(210, 'light'), options);
	assert.ok(luminance(dark['titleBar.activeBackground']) < 90, dark['titleBar.activeBackground']);
	assert.ok(luminance(light['titleBar.activeBackground']) > 180, light['titleBar.activeBackground']);
	assert.notEqual(dark['titleBar.activeBackground'], '#24292e');
});

test('intensity 0 leaves the theme colors unchanged', () => {
	const colors = buildColors(GITHUB_DARK, glassPalette(210, 'dark'), { targets: ['statusBar'], intensity: 0, accentBorder: false });
	assert.deepEqual(colors, { 'statusBar.background': '#24292e' });
});

test('accent borders are semi-transparent and only for chosen targets', () => {
	const colors = buildColors(GITHUB_DARK, { tint: '#3366ff', accent: '#3366ff' }, { targets: ['titleBar', 'bogus'], intensity: 20, accentBorder: true });
	assert.equal(colors['titleBar.border'], '#3366ffb3');
	assert.equal(colors['statusBar.border'], undefined);
	assert.equal(colors['statusBar.background'], undefined);
});

test('mergeColors keeps the user keys and replaces only owned keys', () => {
	const existing = { 'editor.background': '#000000', 'statusBar.background': '#ff0000', 'titleBar.border': '#ff0000', 'statusBar.foreground': '#ffffff' };
	const merged = mergeColors(existing, { 'statusBar.background': '#111111' });
	assert.deepEqual(merged, { 'editor.background': '#000000', 'statusBar.background': '#111111' });
});

test('withoutOwnedColors removes every key the extension writes', () => {
	const all = buildColors(GITHUB_DARK, glassPalette(10, 'dark'), { targets: ALL_TARGETS, intensity: 22, accentBorder: true });
	assert.deepEqual(withoutOwnedColors({ ...all, 'editor.background': '#000000' }), { 'editor.background': '#000000' });
});

test('sameColors ignores key order', () => {
	assert.ok(sameColors({ a: '1', b: '2' }, { b: '2', a: '1' }));
	assert.ok(sameColors(undefined, {}));
	assert.ok(!sameColors({ a: '1' }, { a: '2' }));
});

test('resolveThemeColors merges the include chain, child colors winning', async () => {
	const files = {
		'/t/child.json': { include: './base.json', colors: { a: 'child', c: 'child' } },
		'/t/base.json': { include: './root.json', colors: { a: 'base', b: 'base' } },
		'/t/root.json': { colors: { d: 'root' } },
	};
	const read = async (location) => files[location];
	const resolve = (from, relative) => `${from.slice(0, from.lastIndexOf('/'))}/${relative.replace('./', '')}`;
	assert.deepEqual(await resolveThemeColors(read, resolve, '/t/child.json'), { d: 'root', a: 'child', b: 'base', c: 'child' });
});
