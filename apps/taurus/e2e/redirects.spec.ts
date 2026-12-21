import { expect, test } from '@playwright/test';

const mockPort = process.env.MOCK_PORT ?? '4546';
const apiUrl = `http://127.0.0.1:${mockPort}`;

test.describe('redirects', () => {
  test('sends the wiki paths to the wiki site', async ({ request }) => {
    const index = await request.get('/wiki', { maxRedirects: 0 });
    expect(index.status()).toBeGreaterThanOrEqual(300);
    expect(index.status()).toBeLessThan(400);
    expect(index.headers()['location']).toBe('https://wiki.example.test/');

    const nested = await request.get('/wiki/armor', { maxRedirects: 0 });
    expect(nested.headers()['location']).toBe('https://wiki.example.test/armor');
  });

  test('sends the legal pages to the api', async ({ request }) => {
    const privacy = await request.get('/info/privacy', { maxRedirects: 0 });
    expect(privacy.headers()['location']).toBe(`${apiUrl}/misc/privacy`);

    const terms = await request.get('/info/terms', { maxRedirects: 0 });
    expect(terms.headers()['location']).toBe(`${apiUrl}/misc/terms`);
  });
});
