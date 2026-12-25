import type { SitePage } from "@/shared/api/site";

export type SiteVersion = "v1" | "v2";

const V2_PREFIX = "/v2";

/** Internal pages that exist in both versions. Global API redirects stay unversioned. */
const VERSIONED_PATHS: Record<string, true> = {
  "/": true,
  "/gallery": true,
  "/rules": true,
  "/servers": true,
  "/support": true,
  "/status": true,
  "/start": true,
  "/credits": true,
};

const normalizePath = (path: string) =>
  path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;

export const getSiteVersion = (pathname?: string | null): SiteVersion =>
  pathname === V2_PREFIX || pathname?.startsWith(`${V2_PREFIX}/`) ? "v2" : "v1";

const EDITABLE_PATHS: Record<string, SitePage> = {
  "/": "home",
  "/servers": "servers",
  "/start": "start",
  "/support": "support",
};

export const resolveVersionHref = (
  pathname: string | undefined | null,
  href: string,
): string => {
  if (getSiteVersion(pathname) !== "v2") return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;

  const match = href.match(/^([^?#]*)([?#].*)?$/);
  const rawPath = match?.[1] ?? href;
  const suffix = match?.[2] ?? "";
  const path = normalizePath(rawPath);

  if (path === V2_PREFIX || path.startsWith(`${V2_PREFIX}/`)) return href;
  if (!VERSIONED_PATHS[path]) return href;

  return path === "/" ? `${V2_PREFIX}${suffix}` : `${V2_PREFIX}${path}${suffix}`;
};

export const switchVersionHref = (
  pathname: string,
  target: SiteVersion,
): string => {
  const current = getSiteVersion(pathname) === "v2";
  const unversioned = current
    ? pathname === V2_PREFIX
      ? "/"
      : pathname.startsWith(`${V2_PREFIX}/`)
        ? pathname.slice(V2_PREFIX.length) || "/"
        : pathname
    : pathname;

  const path = normalizePath(unversioned);

  if (target === "v1") return path;
  return path === "/" ? V2_PREFIX : `${V2_PREFIX}${path}`;
};

/** Page whose content the in-place editor edits, or null off the editable pages. */
export const editableSitePage = (pathname?: string | null): SitePage | null => {
  if (!pathname) return null;

  return EDITABLE_PATHS[switchVersionHref(pathname, "v1")] ?? null;
};
