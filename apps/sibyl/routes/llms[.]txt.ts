import { createFileRoute } from '@tanstack/react-router';
import { llms } from 'fumadocs-core/source';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { getSource } from '@/lib/content/source';

export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: async () => {
        const body = await llms(() => getSource(DEFAULT_SERVER).get()).index();
        return new Response(`${body}\n`, {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});
