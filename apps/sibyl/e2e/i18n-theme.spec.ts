import { type BrowserContext, expect, test } from '@playwright/test';
import pg from 'pg';
import { E2E_ORIGIN } from './utils';

const setCookie = (context: BrowserContext, name: string, value: string) =>
  context.addCookies([{ name, value, url: E2E_ORIGIN }]);

test.describe('locale', () => {
  test('defaults to Russian', async ({ page }) => {
    await page.goto('/armor');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.locator('h1')).toContainText('E2E Броня');
  });

  test('serves the fresh translation for the English cookie', async ({ page, context }) => {
    await setCookie(context, 'locale', 'en');
    await page.goto('/armor');

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toContainText('E2E Armour');
    await expect(page.getByText('Game aspects').first()).toBeVisible();
  });

  test('switches the language from the header flag', async ({ page }) => {
    await page.goto('/armor');
    await page.getByTestId('language-menu').click();
    await page.getByRole('menuitem', { name: 'English' }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toContainText('E2E Armour');
  });
});

test.describe('stale translation', () => {
  test('falls back to Russian and leaves the search index', async ({ context, page, request }) => {
    const databaseUrl = process.env.E2E_DATABASE_URL;
    test.skip(!databaseUrl, 'needs the e2e database');

    const client = new pg.Client({ connectionString: databaseUrl });
    await client.connect();

    const revalidate = () =>
      request.post('/api/wiki/revalidate', {
        headers: { authorization: 'Bearer e2e-revalidate-token' },
      });

    try {
      // mark the source as changed without touching the stored translation
      await client.query(
        `update wiki_pages set content_hash = 'stale' || content_hash
         where server = 'bisquite' and slug = 'armor'`,
      );
      expect((await revalidate()).ok()).toBeTruthy();

      await setCookie(context, 'locale', 'en');
      await page.goto('/armor');

      await expect(page.locator('h1')).toContainText('E2E Броня');
      await expect(page.getByTestId('translation-stale')).toBeVisible();

      const search = await request.get('/api/search?query=armour', {
        headers: { cookie: 'locale=en' },
      });
      expect(await search.json()).toEqual([]);
    } finally {
      await client.query(
        `update wiki_pages set content_hash = substr(content_hash, 6)
         where server = 'bisquite' and slug = 'armor' and content_hash like 'stale%'`,
      );
      await revalidate();
      await client.end();
    }
  });
});

test.describe('theme', () => {
  test('renders the theme from the cookie without a flash', async ({ page, context }) => {
    await page.goto('/armor');
    await expect(page.locator('html')).toHaveClass(/dark/);

    await setCookie(context, 'theme', 'light');
    await page.goto('/armor');
    await expect(page.locator('html')).toHaveClass(/light/);
  });

  test('stores the choice when switched from the header icon', async ({ page, context }) => {
    await page.goto('/armor');
    await page.getByTestId('theme-toggle').click();

    await expect(page.locator('html')).toHaveClass(/light/);
    const cookies = await context.cookies();
    expect(cookies.find((cookie) => cookie.name === 'theme')?.value).toBe('light');
  });
});
