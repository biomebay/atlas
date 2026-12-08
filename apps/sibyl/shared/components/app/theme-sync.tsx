'use client';

import { reatomComponent } from '@reatom/npm-react';
import { $theme, type Theme } from '@/shared/models/theme.model';

export const ThemeSync = reatomComponent<{ theme: Theme }>(({ ctx, theme }) => {
  if (ctx.get($theme) === null) $theme(ctx, theme);
  return null;
});
