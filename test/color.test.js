'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hueFor, hslToHex, paletteFor } = require('../src/color');
const { buildColors, mergeColors, withoutOwnedColors, sameColors } = require('../src/tint');

test('hslToHex converts known colors', () => {
	assert.equal(hslToHex(0, 100, 50), '#ff0000');
	assert.equal(hslToHex(120, 100, 50), '#00ff00');
	assert.equal(hslToHex(240, 100, 50), '#0000ff');
	assert.equal(hslToHex(0, 0, 0), '#000000');
	assert.equal(hslToHex(0, 0, 100), '#ffffff');
});

test('hueFor is stable and in range', () => {
	const seed = 'file:///Users/me/project';
	assert.equal(hueFor(seed), hueFor(seed));
	assert.ok(hueFor(seed) >= 0 && hueFor(seed) < 360);
	assert.notEqual(hueFor('file:///a'), hueFor('file:///b'));
});

test('default palette background is near-black', () => {
	const { background } = paletteFor(200, { saturation: 30, lightness: 15 });
	const channels = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16));
	assert.ok(Math.max(...channels) < 64, `${background} should be dark`);
});

test('buildColors only sets the chosen targets', () => {
	const palette = { background: '#111111', accent: '#3366ff' };
	const colors = buildColors(palette, { targets: ['statusBar'], accentBorder: false });
	assert.deepEqual(colors, { 'statusBar.background': '#111111', 'statusBar.foreground': '#e7e7e7' });
});

test('buildColors adds accent borders when asked', () => {
	const palette = { background: '#111111', accent: '#3366ff' };
	const colors = buildColors(palette, { targets: ['titleBar', 'bogus'], accentBorder: true });
	assert.equal(colors['titleBar.border'], '#3366ff');
	assert.equal(colors['statusBar.border'], undefined);
});

test('mergeColors keeps the user keys and replaces only owned keys', () => {
	const existing = { 'editor.background': '#000000', 'statusBar.background': '#ff0000', 'titleBar.border': '#ff0000' };
	const merged = mergeColors(existing, { 'statusBar.background': '#111111' });
	assert.deepEqual(merged, { 'editor.background': '#000000', 'statusBar.background': '#111111' });
});

test('withoutOwnedColors removes every key the extension writes', () => {
	const palette = { background: '#111111', accent: '#3366ff' };
	const all = buildColors(palette, { targets: ['titleBar', 'activityBar', 'statusBar'], accentBorder: true });
	assert.deepEqual(withoutOwnedColors({ ...all, 'editor.background': '#000000' }), { 'editor.background': '#000000' });
});

test('sameColors ignores key order', () => {
	assert.ok(sameColors({ a: '1', b: '2' }, { b: '2', a: '1' }));
	assert.ok(sameColors(undefined, {}));
	assert.ok(!sameColors({ a: '1' }, { a: '2' }));
});
