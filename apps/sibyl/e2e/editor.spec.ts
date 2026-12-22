import { expect, test } from '@playwright/test';
import pg from 'pg';
import { actAs, E2E_ORIGIN } from './utils';

test.describe('editor access', () => {
  test('hides the badge and forbids saving for an anonymous visitor', async ({ context, page, request }) => {
    await page.goto('/armor');
    await expect(page.getByTestId('user-menu')).toHaveCount(0);
    await expect(page.getByTestId('edit-page')).toHaveCount(0);

    const response = await request.put('/api/wiki/pages/armor', {
      data: { title: 'Hacked', html: '<p>nope</p>' },
    });
    expect(response.status()).toBe(403);
  });

  test('loads the fallback head from the configured volume host', async ({ context, page }) => {
    await actAs(context, 'viewer');
    await page.route('https://volume.example.test/static/fallback/steve_head.png', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      }),
    );
    await page.goto('/armor');

    await expect(page.getByTestId('user-menu').locator('img')).toHaveAttribute(
      'src',
      'https://volume.example.test/static/fallback/steve_head.png',
    );
  });

  test('falls back to the volume head when the skin fails to load', async ({ context, page }) => {
    await actAs(context, 'editor');
    await page.route('https://volume.example.test/avatars/**', (route) =>
      route.fulfill({ status: 404, body: '' }),
    );
    await page.route('https://volume.example.test/static/fallback/steve_head.png', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
      }),
    );
    await page.goto('/armor');

    await expect(page.getByTestId('user-menu').locator('img')).toHaveAttribute(
      'src',
      'https://volume.example.test/static/fallback/steve_head.png',
    );
  });

  test('shows the badge but not the editor chip for a reader', async ({ context, page }) => {
    await actAs(context, 'viewer');
    await page.goto('/armor');

    await expect(page.getByTestId('user-menu')).toBeVisible();
    await page.getByTestId('user-menu').click();
    await expect(page.getByTestId('editor-chip')).toHaveCount(0);
    await expect(page.getByTestId('edit-page')).toHaveCount(0);
  });

  test('lets an editor change a page', async ({ context, page }) => {
    await actAs(context, 'editor');
    await page.goto('/armor');

    await page.getByTestId('user-menu').click();
    await expect(page.getByTestId('editor-chip')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByTestId('edit-page').click();
    const title = page.getByTestId('page-title');
    await expect(title).toHaveValue('E2E Броня');
    await title.fill('E2E Броня (правка)');

    await Promise.all([page.waitForLoadState('networkidle'), page.getByTestId('save-page').click()]);
    await expect(page.locator('h1')).toContainText('E2E Броня (правка)');

    const databaseUrl = process.env.E2E_DATABASE_URL;
    if (databaseUrl) {
      const client = new pg.Client({ connectionString: databaseUrl });
      await client.connect();
      try {
        const pages = await client.query(
          'select title from wiki_pages where server = $1 and slug = $2',
          ['bisquite', 'armor'],
        );
        expect(pages.rows.map((row) => row.title)).toContain('E2E Броня (правка)');
      } finally {
        await client.end();
      }
    }

    // restore fixture
    await page.goto('/armor');
    await page.getByTestId('edit-page').click();
    await page.getByTestId('page-title').fill('E2E Броня');
    await Promise.all([
      page.waitForLoadState('networkidle'),
      page.getByTestId('save-page').click(),
    ]);
    await expect(page.locator('h1')).toContainText('E2E Броня');
  });

  test('rejects a stale version instead of overwriting', async ({ context }) => {
    await actAs(context, 'editor');

    const response = await context.request.put('/api/wiki/pages/armor?server=bisquite', {
      data: { title: 'Stale editor', html: '<p>stale</p>', version: 999_999 },
    });

    expect(response.status()).toBe(409);
  });

  test('keeps editor history and loads a revision', async ({ context, page }) => {
    await actAs(context, 'editor');
    await page.goto('/armor');

    await page.getByTestId('edit-page').click();
    await page.getByTestId('page-title').fill('E2E Броня история');
    await Promise.all([
      page.waitForLoadState('networkidle'),
      page.getByTestId('save-page').click(),
    ]);
    await expect(page.locator('h1')).toContainText('E2E Броня история');

    await page.getByTestId('history-page').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('E2E Броня история');

    await page.locator('[data-testid^="history-load-"]').first().click();
    await expect(page.getByTestId('page-title')).toHaveValue('E2E Броня история');
    await page.getByTestId('cancel-edit').click();

    // restore fixture
    await page.getByTestId('edit-page').click();
    await page.getByTestId('page-title').fill('E2E Броня');
    await Promise.all([
      page.waitForLoadState('networkidle'),
      page.getByTestId('save-page').click(),
    ]);
    await expect(page.locator('h1')).toContainText('E2E Броня');
  });

  test('writes to the server of the page', async ({ context, page }) => {
    await actAs(context, 'editor');
    await page.goto('/muffin/armor');

    await page.getByTestId('edit-page').click();
    await page.getByTestId('page-title').fill('E2E Броня Маффина (правка)');
    await Promise.all([page.waitForLoadState('networkidle'), page.getByTestId('save-page').click()]);
    await expect(page.locator('h1')).toContainText('E2E Броня Маффина (правка)');

    const databaseUrl = process.env.E2E_DATABASE_URL;
    if (databaseUrl) {
      const client = new pg.Client({ connectionString: databaseUrl });
      await client.connect();
      try {
        const pages = await client.query(
          'select server, title from wiki_pages where slug = $1 order by server',
          ['armor'],
        );
        expect(pages.rows).toEqual([
          { server: 'bisquite', title: 'E2E Броня' },
          { server: 'muffin', title: 'E2E Броня Маффина (правка)' },
        ]);
      } finally {
        await client.end();
      }
    }

    // default server keeps its own article
    await page.goto('/armor');
    await expect(page.locator('h1')).toContainText('E2E Броня');

    // restore fixture
    await page.goto('/muffin/armor');
    await page.getByTestId('edit-page').click();
    await page.getByTestId('page-title').fill('E2E Броня Маффина');
    await Promise.all([page.waitForLoadState('networkidle'), page.getByTestId('save-page').click()]);
    await expect(page.locator('h1')).toContainText('E2E Броня Маффина');
  });
});
