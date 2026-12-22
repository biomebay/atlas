import { createFileRoute } from '@tanstack/react-router';
import { llms } from 'fumadocs-core/source';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { toMarkdown } from '@/lib/content/html';
import { listLocalizedPages } from '@/lib/content/pages';
import { getSource } from '@/lib/content/source';
import { getLocale } from '@/lib/i18n/locale';

export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: async () => {
        const locale = await getLocale();
        const localized = new Map(
          (await listLocalizedPages(DEFAULT_SERVER, locale)).map((page) => [page.slug, page]),
        );

        const body = await llms(() => getSource(DEFAULT_SERVER).get(), {
          renderPage: async (page) => {
            const translated = localized.get(page.slugs.join('/'));
            return `# ${translated?.title ?? page.data.title} (${page.url})\n\n${toMarkdown(translated?.html ?? '')}`;
          },
        }).full();

        return new Response(`${body}\n`, {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});
