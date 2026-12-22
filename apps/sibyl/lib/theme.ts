import { getCookie } from '@tanstack/react-start/server';

export type Theme = 'light' | 'dark';

export const THEME_COOKIE = 'theme';
export const DEFAULT_THEME: Theme = 'dark';

/** Theme cookie; default dark so the server renders the right `<html>` class. */
export async function getServerTheme(): Promise<Theme> {
  const value = getCookie(THEME_COOKIE);
  return value === 'light' || value === 'dark' ? value : DEFAULT_THEME;
}
