import type { PageContext } from "vike/types";
import { env } from "../env";

export const getUrl = (pageCtx: PageContext) => `${env.VITE_LANDING_ENDPOINT}${pageCtx.urlPathname}`
export const getStaticObject = (path: string, target: string) => `${env.VITE_VOLUME_URL}/static/${path}/${target}`
/** A key that already contains the folder, e.g. `images/offenburg-1.webp`. */
export const getStaticAsset = (key: string) => `${env.VITE_VOLUME_URL}/static/${key.replace(/^\/+/, "")}`
/** The reverse for edit mode: an absolute static URL back to its bucket key. */
export const toStaticKey = (url: string) =>
  url.replace(`${env.VITE_VOLUME_URL}/static/`, "").replace(/^\/+/, "")

type LauncherPlatform = "windows-x86_64" | "darwin-aarch64"

/**
 * Stable launcher links: the API resolves the current prod release itself, so the
 * landing never carries a channel, version or file name.
 */
export const getLauncherDownloadUrl = (platform: LauncherPlatform) =>
  `${env.PUBLIC_ENV__API_URL}/releases/download/${platform}`

/**
 * Title suffix. A title that already carries the brand stays as is, so the
 * landing page can lead with the keyword instead of repeating "Biomebay".
 */
export const wrapTitle = (title: string) =>
  /biomebay/i.test(title) ? title : `${title} - Biomebay`

export const isError = (e: Error | unknown): e is Error => e instanceof Error;
