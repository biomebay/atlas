/**
 * Generates `sitemap.xml` and `robots.txt` for the landing build.
 *
 *   pnpm --filter taurus seo   # after `vike build`
 *
 * URLs are canonical, so redirecting entries (`/info/privacy`, `/info/terms`,
 * `/info/contacts`, `/wiki`, `/discord`, `/telegram`) stay out of the sitemap.
 * `lastmod` comes from the last git commit that touched the page directory, so
 * the file only changes when the page actually changes.
 */
import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

type Route = {
  path: string
  /** Page directory used for the git `lastmod`. */
  page: string
  priority: string
  changefreq: "daily" | "weekly" | "monthly" | "yearly" | "hourly"
}

const ROUTES: Route[] = [
  { path: "/", page: "pages/index", priority: "1.0", changefreq: "daily" },
  { path: "/start", page: "pages/start", priority: "0.9", changefreq: "weekly" },
  { path: "/servers", page: "pages/servers", priority: "0.9", changefreq: "weekly" },
  { path: "/status", page: "pages/status", priority: "0.7", changefreq: "hourly" },
  { path: "/gallery", page: "pages/gallery", priority: "0.7", changefreq: "weekly" },
  { path: "/rules", page: "pages/rules", priority: "0.6", changefreq: "monthly" },
  { path: "/support", page: "pages/support", priority: "0.6", changefreq: "monthly" },
  { path: "/credits", page: "pages/credits", priority: "0.3", changefreq: "yearly" },
]

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const repoRoot = resolve(appRoot, "../..")
const fileEnv = loadEnv("production", appRoot, "VITE_")
const BASE_URL = (process.env["VITE_LANDING_URL"] ?? fileEnv.VITE_LANDING_URL)?.replace(/\/+$/, "")
if (!BASE_URL) {
  throw new Error("VITE_LANDING_URL is required")
}
const stage = process.env["STAGE"] ?? "dev"
const isProd = stage === "prod"

/** Last commit date for a page directory, empty when git is unavailable. */
function lastModified(page: string): string {
  const result = spawnSync(
    "git",
    ["-C", repoRoot, "log", "-1", "--format=%cI", "--", `apps/taurus/${page}`],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  )

  return result.status === 0 ? result.stdout.trim() : ""
}

const urls = ROUTES.map((route) => {
  const lastmod = lastModified(route.page)
  const lines = [
    "  <url>",
    `    <loc>${BASE_URL}${route.path}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
    `    <changefreq>${route.changefreq}</changefreq>`,
    `    <priority>${route.priority}</priority>`,
    "  </url>",
  ]

  return lines.join("\n")
}).join("\n")

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`

const robots = isProd
  ? `User-agent: *
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`
  : `User-agent: *
Disallow: /
`

// The build output is the deploy artifact; `public/` keeps hand-maintained dev
// copies so a plain `vite dev` still serves something sensible.
const distClient = join(appRoot, "dist/client")
if (!existsSync(distClient)) {
  console.error(`[seo] ${distClient} does not exist, run after vike build`)
  process.exit(1)
}

writeFileSync(join(distClient, "sitemap.xml"), sitemap)
writeFileSync(join(distClient, "robots.txt"), robots)

console.log(`[seo] ${ROUTES.length} urls, stage=${stage}, robots=${isProd ? "allow" : "disallow"}`)
