#!/usr/bin/env node
/**
 * Rename a page and keep the old URL alive.
 *
 *   pnpm rename:page --from old/slug --to new/slug
 *   pnpm rename:page --server muffin --from armor --to gear
 *
 * Translations and editor revisions move with the page; the old slug is stored
 * as a redirect and the page route answers 308. Like `sync:wiki`, the script
 * asks the running app to drop its caches when WIKI_REVALIDATE_URL and
 * WIKI_REVALIDATE_TOKEN are set.
 */
import { sql } from 'drizzle-orm';
import { openDb } from './lib/db.mjs';

function arg(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

const from = arg('from');
const to = arg('to');
const server = arg('server') || 'bisquite';

if (!from || !to) {
  console.error('Использование: pnpm rename:page --from <старый> --to <новый> [--server muffin]');
  process.exit(1);
}

if (from === to) {
  console.error('Старый и новый slug совпадают.');
  process.exit(1);
}

const { client, db } = await openDb();

try {
  await db.transaction(async (tx) => {
    const source = await tx.execute(
      sql`select 1 from wiki_pages where server = ${server} and slug = ${from} limit 1`,
    );
    if (source.rows.length === 0) throw new Error(`Страница ${server}/${from} не найдена`);

    const target = await tx.execute(
      sql`select 1 from wiki_pages where server = ${server} and slug = ${to} limit 1`,
    );
    if (target.rows.length > 0) throw new Error(`Страница ${server}/${to} уже существует`);

    // the new row exists before translations and revisions are moved onto it
    await tx.execute(sql`
      insert into wiki_pages
        (server, slug, title, description, html, markdown, content_hash, version,
         section, position, source, updated_at, updated_by)
      select server, ${to}, title, description, html, markdown, content_hash, version,
             section, position, source, updated_at, updated_by
      from wiki_pages
      where server = ${server} and slug = ${from}
    `);

    await tx.execute(sql`
      update wiki_page_translations set slug = ${to}
      where server = ${server} and slug = ${from}
    `);

    await tx.execute(sql`
      update wiki_page_revisions set slug = ${to}
      where server = ${server} and slug = ${from}
    `);

    await tx.execute(sql`
      delete from wiki_pages where server = ${server} and slug = ${from}
    `);

    // redirects that pointed at the old slug now point at the new one
    await tx.execute(sql`
      update wiki_page_redirects set to_slug = ${to}
      where server = ${server} and to_slug = ${from}
    `);

    await tx.execute(sql`
      insert into wiki_page_redirects (server, from_slug, to_slug)
      values (${server}, ${from}, ${to})
      on conflict (server, from_slug) do update set to_slug = excluded.to_slug
    `);

    // renaming back to the previous slug makes the old redirect a self-loop
    await tx.execute(sql`
      delete from wiki_page_redirects
      where server = ${server} and from_slug = to_slug
    `);
  });

  console.log(`✓ ${server}/${from} -> ${server}/${to}`);

  const url = process.env.WIKI_REVALIDATE_URL;
  const token = process.env.WIKI_REVALIDATE_TOKEN;
  if (url && token) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
    });
    console.log(response.ok ? '✓ кэш вики сброшен' : `! не удалось сбросить кэш: HTTP ${response.status}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
