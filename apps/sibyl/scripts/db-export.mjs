#!/usr/bin/env node
/**
 * Snapshot wiki content to `content/seed.json` (`pnpm db:export`).
 * Uploaded images are not included - use `pg_dump` for a full backup.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { asc, getTableColumns } from 'drizzle-orm';
import { wikiPages } from '../lib/db/schema.ts';
import { openDb } from './lib/db.mjs';

async function main() {
  const { client, db } = await openDb();
  // the generated tsvector is not a snapshot field
  const { searchVector, ...columns } = getTableColumns(wikiPages);
  const pages = await db
    .select(columns)
    .from(wikiPages)
    .orderBy(asc(wikiPages.server), asc(wikiPages.position), asc(wikiPages.slug));
  await client.end();

  const target = path.join(process.cwd(), 'content/seed.json');
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(
    target,
    `${JSON.stringify({ exportedAt: new Date().toISOString(), pages }, null, 2)}\n`,
    'utf8',
  );

  console.log(`Страниц: ${pages.length}`);
  console.log(`Снимок: ${path.relative(process.cwd(), target)}`);
}

await main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
