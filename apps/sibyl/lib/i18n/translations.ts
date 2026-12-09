import { and, eq } from 'drizzle-orm';
import { database } from '@/lib/db';
import { wikiPageTranslations } from '@/lib/db/schema';

/** Locales the content is machine translated into. Russian is the source. */
export const TRANSLATION_LOCALES = ['en'] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

export function isTranslationLocale(value: string): value is TranslationLocale {
  return (TRANSLATION_LOCALES as readonly string[]).includes(value);
}

export async function getTranslation(
  server: string,
  slug: string,
  locale: TranslationLocale,
) {
  const db = await database();
  const [row] = await db
    .select()
    .from(wikiPageTranslations)
    .where(
      and(
        eq(wikiPageTranslations.server, server),
        eq(wikiPageTranslations.slug, slug),
        eq(wikiPageTranslations.locale, locale),
      ),
    )
    .limit(1);

  return row ?? null;
}
