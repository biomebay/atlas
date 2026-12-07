/**
 * Keep the destination a player wanted before the auth redirect.
 *
 * `next` is a path only: absolute URLs are rejected so a crafted link cannot
 * turn the login page into an open redirect. `/auth` is rejected as well to
 * avoid a loop when the query is copied between auth screens.
 */
export function isSafeNextPath(value: string | null | undefined): value is string {
	if (!value) return false;
	if (!value.startsWith("/")) return false;
	if (value.startsWith("//")) return false;
	if (value === "/auth" || value.startsWith("/auth?")) return false;

	return true;
}

export function getNextPath(search: Record<string, string | undefined> | null | undefined): string | null {
	const value = search?.next;
	return isSafeNextPath(value) ? value : null;
}

/** Adds a validated `next` query to an auth screen such as `/auth` or `/auth/forgot`. */
export function withAuthNext(base: string, path: string | null | undefined): string {
	if (!isSafeNextPath(path)) return base;

	const separator = base.includes("?") ? "&" : "?";
	return `${base}${separator}next=${encodeURIComponent(path)}`;
}

export function buildAuthRedirect(pathname: string, searchOriginal: string | null | undefined): string {
	return withAuthNext("/auth", `${pathname}${searchOriginal ?? ""}`);
}

/** Full server navigation: Reatom data is rebuilt from the new page context. */
export function goAfterAuth(next: string | null) {
	window.location.replace(next ?? "/");
}
