import { createFileRoute } from '@tanstack/react-router';
import { resolveRoute, pageUrl } from '@/lib/content/default-server';
import { toMarkdown } from '@/lib/content/html';
import { getLocalizedPage } from '@/lib/content/pages';
import { getServers } from '@/lib/content/servers';
import { getLocale } from '@/lib/i18n/locale';

function segmentsOf(pathname: string) {
  const prefix = '/llms.mdx/docs/';
  const rest = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : '';
  const parts = rest.split('/').filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  return parts.at(-1) === 'content.md' ? parts.slice(0, -1) : parts;
}

export const Route = createFileRoute('/llms.mdx/docs/$')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const pathname = new URL(request.url).pathname;
        const { server, slug } = resolveRoute(segmentsOf(pathname), await getServers());
        const page = await getLocalizedPage(server, slug, await getLocale());
        if (!page) return new Response('Not Found', { status: 404 });

        return new Response(
          `# ${page.title} (${pageUrl(server, slug)})\n\n${toMarkdown(page.html)}\n`,
          { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } },
        );
      },
    },
  },
});
