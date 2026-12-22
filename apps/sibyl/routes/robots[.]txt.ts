import { createFileRoute } from '@tanstack/react-router';
import { publicEnv } from '@/lib/env/public';

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () => {
        const body = [
          'User-Agent: *',
          'Allow: /',
          'Disallow: /api/',
          'Disallow: /og/',
          'Disallow: /llms.mdx/',
          '',
          `Sitemap: ${publicEnv.siteUrl}/sitemap.xml`,
          `Host: ${publicEnv.siteUrl}`,
          '',
        ].join('\n');

        return new Response(body, {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});
