import { createFileRoute } from '@tanstack/react-router';
import { pageUrl } from '@/lib/content/default-server';
import { listPages } from '@/lib/content/pages';
import { getServers } from '@/lib/content/servers';
import { publicEnv } from '@/lib/env/public';

const escapeXml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const servers = await getServers();
        const listed = await Promise.all(
          servers.map(async (server) => ({
            server: server.id,
            pages: await listPages(server.id),
          })),
        );

        const urls = listed.flatMap(({ server, pages }) =>
          pages.map((page) => {
            const loc = escapeXml(`${publicEnv.siteUrl}${pageUrl(server, page.slug)}`);
            const lastmod = new Date(page.updatedAt).toISOString();
            const priority = page.slug === '' ? '1.0' : '0.7';
            return `<url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
          }),
        );

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`;
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml; charset=utf-8' },
        });
      },
    },
  },
});
