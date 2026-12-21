#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fileEnv = loadEnv("production", appRoot, "VITE_");
const appUrl = (process.env.VITE_APP_URL ?? fileEnv.VITE_APP_URL)?.replace(/\/+$/, "");
if (!appUrl) {
	console.error("VITE_APP_URL is required to generate sitemap.xml and robots.txt");
	process.exit(1);
}

const outputDir = resolve(appRoot, "dist/client");
mkdirSync(outputDir, { recursive: true });

const pages = ["/ratings", "/lands", "/"];
const urls = pages
	.map(
		(path) => `  <url>
    <loc>${appUrl}${path}</loc>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>`,
	)
	.join("\n");
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
const robots = `User-agent: *
Allow: /

Sitemap: ${appUrl}/sitemap.xml
`;

writeFileSync(resolve(outputDir, "sitemap.xml"), sitemap);
writeFileSync(resolve(outputDir, "robots.txt"), robots);
console.log(`[seo] minotaur: ${pages.length} urls for ${appUrl}`);
