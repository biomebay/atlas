type EventData = Record<string, string | number | boolean | null | undefined>;

type Umami = {
  track: (name: string, data?: EventData) => void;
};

/**
 * Umami tracker bridge. The tracker script is deferred and only runs on the
 * domains listed in `+Head.tsx`, so this is a silent no-op on the server, in
 * local runs and when an adblocker swallows `/k7.js`.
 */
export function track(name: string, data?: EventData) {
  if (typeof window === "undefined") return;

  const umami = (window as Window & { umami?: Umami }).umami;
  if (!umami) return;

  try {
    umami.track(name, data);
  } catch {
    // Analytics must never break the page.
  }
}
