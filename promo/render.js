'use strict';

/**
 * Renders the Window Tint icon, preview stills, promo video and README GIF.
 *
 * Usage:
 *   node render.js icon            -> ../images/icon.png
 *   node render.js stills 3 9 14   -> out/still-<t>.png for each time in seconds
 *   node render.js video           -> out/window-tint-promo.mp4
 *   node render.js gif             -> ../images/demo.gif (from the video)
 */

const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const FPS = 30;
const WIDTH = 1920;
const HEIGHT = 1080;
const OUT_DIR = path.join(__dirname, 'out');
const IMAGES_DIR = path.join(__dirname, '..', 'images');
const VIDEO_PATH = path.join(OUT_DIR, 'window-tint-promo.mp4');

function fileUrl(name) {
	return `file://${path.join(__dirname, name)}`;
}

async function withPage(viewport, run) {
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
		await run(page);
	} finally {
		await browser.close();
	}
}

async function openScene(page) {
	await page.goto(fileUrl('scene.html'));
	await page.evaluate(() => document.fonts.ready);
	await page.waitForFunction(() => [...document.images].every((img) => img.complete));
}

async function renderIcon() {
	await withPage({ width: 256, height: 256 }, async (page) => {
		await page.goto(fileUrl('icon.html'));
		await page.screenshot({ path: path.join(IMAGES_DIR, 'icon.png'), omitBackground: true });
	});
}

async function renderStills(times) {
	await withPage({ width: WIDTH, height: HEIGHT }, async (page) => {
		await openScene(page);
		for (const t of times) {
			await page.evaluate((time) => window.renderAt(time), Number(t));
			await page.screenshot({ path: path.join(OUT_DIR, `still-${t}.png`) });
		}
	});
}

function startEncoder() {
	const args = [
		'-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
		'-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
		'-movflags', '+faststart', VIDEO_PATH,
	];
	return spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'inherit'] });
}

function finish(encoder) {
	return new Promise((resolve, reject) => {
		encoder.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
		encoder.stdin.end();
	});
}

async function renderVideo() {
	await withPage({ width: WIDTH, height: HEIGHT }, async (page) => {
		await openScene(page);
		const duration = await page.evaluate(() => window.DURATION);
		const encoder = startEncoder();
		for (let frame = 0; frame < duration * FPS; frame++) {
			await page.evaluate((time) => window.renderAt(time), frame / FPS);
			encoder.stdin.write(await page.screenshot({ type: 'png' }));
		}
		await finish(encoder);
	});
}

function run(command, args) {
	return new Promise((resolve, reject) => {
		spawn(command, args, { stdio: 'inherit' }).on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`))));
	});
}

async function renderGif() {
	const filter = 'fps=15,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=sierra2_4a';
	await run('ffmpeg', ['-y', '-ss', '4.8', '-t', '7.6', '-i', VIDEO_PATH, '-vf', filter, '-loop', '0', path.join(IMAGES_DIR, 'demo.gif')]);
}

const COMMANDS = {
	icon: renderIcon,
	stills: renderStills,
	video: renderVideo,
	gif: renderGif,
};

async function main() {
	const [command, ...args] = process.argv.slice(2);
	const task = COMMANDS[command];
	if (!task) {
		throw new Error(`Usage: node render.js <${Object.keys(COMMANDS).join('|')}> [args]`);
	}
	fs.mkdirSync(OUT_DIR, { recursive: true });
	fs.mkdirSync(IMAGES_DIR, { recursive: true });
	await task(args);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
