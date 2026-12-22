import { getCookie, getRequestHeader } from '@tanstack/react-start/server';
import { baseLocale, isLocale, type Locale } from '@/paraglide/runtime';

export const LOCALE_COOKIE = 'locale';
export const LOCALES: Locale[] = ['ru', 'en'];
export const DEFAULT_LOCALE: Locale = baseLocale as Locale;

/** First supported language from `Accept-Language`. */
export function detectLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;

  const ranked = acceptLanguage
    .split(',')
    .map((part) => {
      const [tag, quality] = part.trim().split(';q=');
      return {
        language: tag.split('-')[0].toLowerCase(),
        quality: Number.parseFloat(quality ?? '1') || 0,
      };
    })
    .sort((a, b) => b.quality - a.quality);

  for (const entry of ranked) {
    if (isLocale(entry.language)) return entry.language;
  }

  return DEFAULT_LOCALE;
}

/** Current locale: cookie wins, then `Accept-Language`. */
export async function getLocale(): Promise<Locale> {
  const cookie = getCookie(LOCALE_COOKIE);
  if (isLocale(cookie)) return cookie;

  return detectLocale(getRequestHeader('accept-language'));
}
