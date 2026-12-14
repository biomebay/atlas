/**
 * Last-seen bucket for a player profile: "never" when the account has no
 * activity at all, "just now" for under a minute (and future timestamps),
 * minutes/hours/days up to 29 days, "a month" for 30-59 days, the exact date
 * for 60-89 days and "long ago" from 90 days.
 */
export type LastSeenKind =
  | { kind: "never" }
  | { kind: "just-now" }
  | { kind: "relative"; amount: number; unit: "minute" | "hour" | "day" }
  | { kind: "month" }
  | { kind: "date"; date: Date }
  | { kind: "long-ago" };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Thresholds in days: 30-59 is "a month", 60-89 is the date, 90+ is "long ago". */
export const LAST_SEEN_MONTH_DAYS = 30;
export const LAST_SEEN_DATE_DAYS = 60;
export const LAST_SEEN_LONG_AGO_DAYS = 90;

export function lastSeenKind(iso: string | null | undefined, now = Date.now()): LastSeenKind {
  if (!iso) return { kind: "never" };

  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return { kind: "never" };

  const diff = now - time;
  if (diff < MINUTE_MS) return { kind: "just-now" };

  const minutes = Math.floor(diff / MINUTE_MS);
  if (minutes < 60) return { kind: "relative", amount: minutes, unit: "minute" };

  const hours = Math.floor(diff / HOUR_MS);
  if (hours < 24) return { kind: "relative", amount: hours, unit: "hour" };

  const days = Math.floor(diff / DAY_MS);
  if (days < LAST_SEEN_MONTH_DAYS) return { kind: "relative", amount: days, unit: "day" };
  if (days < LAST_SEEN_DATE_DAYS) return { kind: "month" };
  if (days < LAST_SEEN_LONG_AGO_DAYS) return { kind: "date", date: new Date(time) };

  return { kind: "long-ago" };
}

export type LastSeenMessages = {
  prefix: (when: string) => string;
  never: string;
  justNow: string;
  month: string;
  longAgo: string;
};

/** Formats the bucket with Intl so every locale gets its own plurals and date order. */
export function formatLastSeen(
  iso: string | null | undefined,
  locale: string,
  now: number,
  messages: LastSeenMessages,
): string {
  const bucket = lastSeenKind(iso, now);

  switch (bucket.kind) {
    case "never":
      return messages.never;
    case "just-now":
      return messages.justNow;
    case "month":
      return messages.month;
    case "long-ago":
      return messages.longAgo;
    case "date": {
      const date = new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(bucket.date);

      return messages.prefix(date);
    }
    case "relative": {
      const relative = new Intl.RelativeTimeFormat(locale, { numeric: "always" }).format(
        -bucket.amount,
        bucket.unit,
      );

      return messages.prefix(relative);
    }
  }
}
