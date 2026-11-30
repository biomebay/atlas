'use client';

import { reatomComponent } from '@reatom/npm-react';
import type { Locale } from '@/paraglide/runtime';
import { $locale, setLocale } from '@/shared/models/locale.model';

export const LocaleSync = reatomComponent<{ locale: Locale }>(({ ctx, locale }) => {
  if (ctx.spy($locale) !== locale) setLocale(ctx, locale);
  return null;
});
