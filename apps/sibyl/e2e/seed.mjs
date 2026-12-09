import { createHash } from 'node:crypto';
import pg from 'pg';

/**
 * Fixtures for e2e: a couple of pages in the shape the app stores them, one page with a
 * fresh English translation. Every row is upserted, so the seed can run on a dirty e2e
 * database and a stale fixture never breaks the run.
 */
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required');
if (!/e2e/i.test(connectionString)) {
  throw new Error('DATABASE_URL must point to the e2e database, not to a real one');
}

const sourceHash = (title, description, html) =>
  createHash('sha256').update(`${title}\n${description}\n${html}`).digest('hex').slice(0, 32);

const PAGES = [
  {
    server: 'bisquite',
    slug: '',
    title: 'E2E Обзор',
    description: 'Обзор вики для e2e',
    section: null,
    position: 0,
    html: '<h2>E2E Обзор</h2><p>Стартовая страница для e2e.</p>',
  },
  {
    server: 'bisquite',
    slug: 'armor',
    title: 'E2E Броня',
    description: 'Про броню',
    section: 'Аспекты игры',
    position: 1,
    html: '<h2>E2E Броня</h2><p>Есть пять новых видов брони.</p>',
  },
  {
    server: 'bisquite',
    slug: 'mobs',
    title: 'E2E Мобы',
    description: 'Про мобов',
    section: 'Аспекты игры',
    position: 2,
    html: '<h2>E2E Мобы</h2><p>Мобы встречаются в разных биомах.</p>',
  },
  {
    server: 'muffin',
    slug: '',
    title: 'E2E Маффин',
    description: 'Обзор вики Маффина',
    section: null,
    position: 0,
    html: '<h2>E2E Маффин</h2><p>Стартовая страница Маффина.</p>',
  },
  {
    server: 'muffin',
    slug: 'armor',
    title: 'E2E Броня Маффина',
    description: 'Про броню на Маффине',
    section: 'Аспекты игры',
    position: 1,
    html: '<h2>E2E Броня Маффина</h2><p>Своя броня.</p>',
  },
  {
    server: 'spruce',
    slug: '',
    title: 'E2E Сосна',
    description: 'Сервер без секций',
    section: null,
    position: 0,
    html: '<h2>E2E Сосна</h2><p>У этого сервера нет секций.</p>',
  },
];

const client = new pg.Client({ connectionString });
await client.connect();

try {
  for (const page of PAGES) {
    await client.query(
      `insert into wiki_pages (server, slug, title, description, html, section, position, source, updated_at, updated_by)
       values ($1, $2, $3, $4, $5, $6, $7, 'seed', now(), 'e2e')
       on conflict (server, slug) do update set
         title = excluded.title,
         description = excluded.description,
         html = excluded.html,
         section = excluded.section,
         position = excluded.position,
         source = excluded.source,
         updated_at = now(),
         updated_by = excluded.updated_by`,
      [page.server, page.slug, page.title, page.description, page.html, page.section, page.position],
    );
  }

  // the armor page has a fresh English translation, the rest stays Russian
  const armor = PAGES.find((page) => page.slug === 'armor');
  await client.query(
    `insert into wiki_page_translations (server, slug, locale, title, description, html, source_hash, translated_at)
     values ('bisquite', 'armor', 'en', $1, $2, $3, $4, now())
     on conflict (server, slug, locale) do update set
       title = excluded.title,
       description = excluded.description,
       html = excluded.html,
       source_hash = excluded.source_hash,
       translated_at = now()`,
    [
      'E2E Armour',
      'About the armour',
      '<h2>E2E Armour</h2><p>There are five new kinds of armour.</p>',
      sourceHash(armor.title, armor.description, armor.html),
    ],
  );

  await client.query(
    `insert into wiki_section_translations (server, section, locale, title, translated_at)
     values ('bisquite', 'Аспекты игры', 'en', 'Game aspects', now())
     on conflict (server, section, locale) do update set title = excluded.title, translated_at = now()`,
  );

  console.log(`seeded ${PAGES.length} pages`);
} finally {
  await client.end();
}
