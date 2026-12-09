import { and, eq, or, sql } from 'drizzle-orm';
import { sourceHash } from '@/lib/content/hash';
import { toMarkdown } from '@/lib/content/html';
import type { Database } from '@/lib/db';
import { wikiPages } from '@/lib/db/schema';

const BATCH = 100;

/**
 * Rows written before `content_hash` and `markdown` existed get both values on
 * the first database access after a deploy. The hash algorithm matches the one
 * the translator wrote into `wiki_page_translations.source_hash`, so existing
 * translations stay fresh. Best effort: the caller logs and continues.
 */
export async function backfillContent(db: Database) {
  for (;;) {
    const rows = await db
      .select({
        server: wikiPages.server,
        slug: wikiPages.slug,
        title: wikiPages.title,
        description: wikiPages.description,
        html: wikiPages.html,
        markdown: wikiPages.markdown,
        contentHash: wikiPages.contentHash,
      })
      .from(wikiPages)
      .where(
        or(
          eq(wikiPages.contentHash, ''),
          and(eq(wikiPages.markdown, ''), sql`${wikiPages.html} <> ''`),
        ),
      )
      .limit(BATCH);

    if (rows.length === 0) break;

    for (const row of rows) {
      const patch: { contentHash?: string; markdown?: string } = {};
      if (!row.contentHash) patch.contentHash = sourceHash(row);
      if (!row.markdown && row.html) patch.markdown = toMarkdown(row.html);
      if (Object.keys(patch).length === 0) continue;

      await db
        .update(wikiPages)
        .set(patch)
        .where(and(eq(wikiPages.server, row.server), eq(wikiPages.slug, row.slug)));
    }

    if (rows.length < BATCH) break;
  }
}
