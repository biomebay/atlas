import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { database } from '@/lib/db';
import { wikiPageTranslations, wikiPages } from '@/lib/db/schema';
import { pageUrl, resolveRoute } from '@/lib/content/default-server';
import { getServers } from '@/lib/content/servers';
import { getLocale } from '@/lib/i18n/locale';

export const dynamic = 'force-dynamic';

const LIMIT = 20;
type Row = { slug: string; title: string };

/**
 * The search dialog asks from the current page, so the server comes from the
 * referer: `/muffin/armor` searches muffin, everything else searches the default.
 */
async function currentServer(request: Request) {
  const referer = request.headers.get('referer');
  if (!referer) return resolveRoute([], []);

  try {
    const segments = new URL(referer).pathname.split('/').filter(Boolean).map(decodeURIComponent);
    return resolveRoute(segments, await getServers());
  } catch {
    return resolveRoute([], []);
  }
}

/**
 * Full-text search over the generated `search_vector` columns: the Russian
 * source for the default locale, the fresh translations for English. The index
 * is maintained by PostgreSQL, so the route does not scan page HTML.
 */
export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get('query') || '').trim();
  if (!query) return NextResponse.json([]);

  const { server } = await currentServer(request);
  const locale = await getLocale();
  const db = await database();

  const result =
    locale === 'en'
      ? await db.execute<Row>(sql`
          select t.slug, t.title
          from ${wikiPageTranslations} t
          join ${wikiPages} p on p.server = t.server and p.slug = t.slug
          where t.server = ${server}
            and t.locale = 'en'
            and t.source_hash = p.content_hash
            and t.search_vector @@ websearch_to_tsquery('english', ${query})
          order by ts_rank(t.search_vector, websearch_to_tsquery('english', ${query})) desc, t.title
          limit ${LIMIT}
        `)
      : await db.execute<Row>(sql`
          select slug, title
          from ${wikiPages}
          where server = ${server}
            and search_vector @@ websearch_to_tsquery('russian', ${query})
          order by ts_rank(search_vector, websearch_to_tsquery('russian', ${query})) desc, title
          limit ${LIMIT}
        `);

  return NextResponse.json(
    result.rows.map((row) => {
      const url = pageUrl(server, row.slug);
      return { id: url, url, type: 'page' as const, content: row.title };
    }),
  );
}
