'use strict';

const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;

/**
 * The pure project color and the edge accent, per theme kind. Light themes get
 * a slightly darker accent so the edge line stays visible on a pale bar.
 */
const GLASS = {
	dark: { tint: { saturation: 75, lightness: 55 }, accent: { saturation: 70, lightness: 62 } },
	light: { tint: { saturation: 75, lightness: 58 }, accent: { saturation: 65, lightness: 45 } },
};

/**
 * Stable 32-bit FNV-1a hash of a string.
 *
 * @param {string} text
 * @returns {number}
 */
function hashString(text) {
	let hash = FNV_OFFSET;
	for (const char of text) {
		hash ^= char.codePointAt(0);
		hash = Math.imul(hash, FNV_PRIME);
	}
	return hash >>> 0;
}

/**
 * The hue (0-359) a workspace gets by default, derived from its path.
 *
 * @param {string} seed
 * @returns {number}
 */
function hueFor(seed) {
	return hashString(seed) % 360;
}

/**
 * @param {number} value 0-255
 * @returns {string}
 */
function toHexByte(value) {
	return Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, '0');
}

/**
 * Converts HSL (degrees, percent, percent) to a #rrggbb string.
 *
 * @param {number} hue
 * @param {number} saturation
 * @param {number} lightness
 * @returns {string}
 */
function hslToHex(hue, saturation, lightness) {
	const s = saturation / 100;
	const l = lightness / 100;
	const chroma = s * Math.min(l, 1 - l);
	const channel = (offset) => {
		const k = (offset + hue / 30) % 12;
		return 255 * (l - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
	};
	return `#${toHexByte(channel(0))}${toHexByte(channel(8))}${toHexByte(channel(4))}`;
}

/**
 * Parses #rgb, #rgba, #rrggbb or #rrggbbaa into [r, g, b], ignoring alpha.
 *
 * @param {string} hex
 * @returns {[number, number, number] | undefined}
 */
function parseHex(hex) {
	const match = /^#([0-9a-f]{3,8})$/i.exec(hex ?? '');
	if (!match) {
		return undefined;
	}
	const digits = match[1].length <= 4 ? [...match[1]].map((d) => d + d).join('') : match[1];
	return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
}

/**
 * Blends `overlay` into `base` like a tinted glass layer: 0 keeps the base, 1 is the overlay.
 *
 * @param {string} base
 * @param {string} overlay
 * @param {number} amount 0-1
 * @returns {string}
 */
function mixHex(base, overlay, amount) {
	const from = parseHex(base);
	const to = parseHex(overlay);
	const channels = from.map((value, i) => value + (to[i] - value) * amount);
	return `#${channels.map(toHexByte).join('')}`;
}

/**
 * The glass tint and edge accent for a hue on a dark or light theme.
 *
 * @param {number} hue
 * @param {'dark' | 'light'} kind
 * @returns {{tint: string, accent: string}}
 */
function glassPalette(hue, kind) {
	const { tint, accent } = GLASS[kind];
	return {
		tint: hslToHex(hue, tint.saturation, tint.lightness),
		accent: hslToHex(hue, accent.saturation, accent.lightness),
	};
}

module.exports = { hashString, hueFor, hslToHex, parseHex, mixHex, glassPalette };
