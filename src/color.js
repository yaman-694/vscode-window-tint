'use strict';

const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const ACCENT_LIGHTNESS = 50;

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
 * @param {number} value
 * @returns {string}
 */
function toHexByte(value) {
	return Math.round(value * 255).toString(16).padStart(2, '0');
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
		return l - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
	};
	return `#${toHexByte(channel(0))}${toHexByte(channel(8))}${toHexByte(channel(4))}`;
}

/**
 * The dark background tint and the brighter accent for one hue.
 *
 * @param {number} hue
 * @param {{saturation: number, lightness: number}} options
 * @returns {{background: string, accent: string}}
 */
function paletteFor(hue, { saturation, lightness }) {
	return {
		background: hslToHex(hue, saturation, lightness),
		accent: hslToHex(hue, Math.max(saturation, 40), ACCENT_LIGHTNESS),
	};
}

module.exports = { hashString, hueFor, hslToHex, paletteFor };
