#!/usr/bin/env node
/**
 * Captures the README previews from the deployed apps.
 *
 *   pnpm previews
 *   pnpm previews --apps landing,sibyl
 *   PREVIEW_STORAGE_STATE="$(base64 -w0 preview-state.json)" pnpm previews --apps app
 *
 * The output paths are fixed, so the README never has to change: `.github/workflows/previews.yml`
 * runs this on demand and commits the refreshed images. `PREVIEW_STORAGE_STATE` is optional and
 * only needed when the app preview should be captured as a signed-in user.
 *
 * `PREVIEW_URL_LANDING`, `PREVIEW_URL_APP` and `PREVIEW_URL_SIBYL` are required
 * for the selected apps; there are no built-in URLs.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join(ROOT, ".github", "assets");
const FAILURES = path.join(ROOT, "artifacts", "previews");
const VIEWPORT = { width: 1440, height: 900 };

const APPS = {
	landing: {
		urlEnv: "PREVIEW_URL_LANDING",
		file: "preview-landing.webp",
		ready: "main",
	},
	app: {
		urlEnv: "PREVIEW_URL_APP",
		file: "preview-app.webp",
		ready: "main",
		prepare: async (page) => {
			// The guest banner covers the bottom of the page; the preview never showed it.
			const dismiss = page.getByRole("button", { name: "Не показывать" });
			if (await dismiss.count()) {
				await dismiss
					.first()
					.click({ timeout: 2_000 })
					.catch(() => {});
			}
		},
	},
	sibyl: {
		urlEnv: "PREVIEW_URL_SIBYL",
		file: "preview-sibyl.webp",
		ready: "article",
	},
};

const args = process.argv.slice(2);
const option = (name, fallback) => {
	const index = args.indexOf(name);
	return index === -1 ? fallback : args[index + 1];
};

const requested = option("--apps", "all");
const names =
	requested === "all"
		? Object.keys(APPS)
		: requested
				.split(",")
				.map((name) => name.trim())
				.filter(Boolean);

for (const name of names) {
	if (!APPS[name]) {
		console.error(`unknown app "${name}", expected: ${Object.keys(APPS).join(", ")}`);
		process.exit(1);
	}
}

const targets = names.map((name) => {
	const app = APPS[name];
	const url = process.env[app.urlEnv];
	if (!url) {
		console.error(`${app.urlEnv} is required for ${name}`);
		process.exit(1);
	}
	return { ...app, name, url };
});

const storageState = process.env.PREVIEW_STORAGE_STATE
	? JSON.parse(
			process.env.PREVIEW_STORAGE_STATE.trim().startsWith("{")
				? process.env.PREVIEW_STORAGE_STATE
				: Buffer.from(process.env.PREVIEW_STORAGE_STATE, "base64").toString("utf8"),
		)
	: undefined;

const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
for (const app of targets) {
	if (!readme.includes(app.file)) {
		console.error(`README.md does not reference ${app.file}`);
		process.exit(1);
	}
}

const browser = await chromium.launch({
	args: ["--disable-dev-shm-usage", "--disable-gpu"],
});
const images = [];
const failures = [];

for (const app of targets) {
	const { name } = app;
	const context = await browser.newContext({
		viewport: VIEWPORT,
		deviceScaleFactor: 1,
		locale: "ru-RU",
		colorScheme: "dark",
		reducedMotion: "reduce",
		storageState,
	});
	const page = await context.newPage();

	try {
		const response = await page.goto(app.url, { waitUntil: "networkidle", timeout: 60_000 });
		if (!response?.ok()) {
			throw new Error(`HTTP ${response?.status() ?? "no response"}`);
		}

		await page.locator(app.ready).first().waitFor({ state: "visible", timeout: 30_000 });
		await page.evaluate(() => document.fonts.ready);
		if (app.prepare) await app.prepare(page);
		await page.waitForTimeout(1_000);

		const png = await page.screenshot({ type: "png", animations: "disabled", caret: "hide" });
		images.push({ name, file: app.file, png });
	} catch (error) {
		fs.mkdirSync(FAILURES, { recursive: true });
		await page.screenshot({ path: path.join(FAILURES, `${name}.png`) }).catch(() => {});
		failures.push(`${name}: ${error.message}`);
	} finally {
		await context.close();
	}
}

await browser.close();

if (failures.length) {
	console.error(failures.join("\n"));
	process.exit(1);
}

for (const { name, file, png } of images) {
	const target = path.join(ASSETS, file);
	const info = await sharp(png).webp({ quality: 82 }).toFile(target);
	console.log(`${name}: ${file} ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KiB`);
}
