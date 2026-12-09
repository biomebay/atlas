import { sql } from 'drizzle-orm';
import {
  customType,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/** PostgreSQL bytea: drizzle has no built-in column type for it. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea';
  },
});

/** PostgreSQL tsvector for the full-text search indexes. */
const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector';
  },
});

/**
 * Wiki content, one page per server. Tables are prefixed with `wiki_` so the
 * database can be shared with other Biomebay services. Migrations live in
 * `drizzle/` and are applied by `lib/db/index.ts` on start, so this file is the
 * single source of truth.
 *
 * The default server is repeated as a literal here and in the scripts: this file
 * is loaded by Node directly (type stripping), which does not resolve extensionless
 * relative imports. `lib/content/default-server.ts` is the app-side source and must
 * keep the same value (`bisquite`).
 */
export const wikiPages = pgTable(
  'wiki_pages',
  {
    server: text('server').notNull().default('bisquite'),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    html: text('html').notNull().default(''),
    markdown: text('markdown').notNull().default(''),
    /** sha256 of title/description/html at write time, marks translations stale. */
    contentHash: text('content_hash').notNull().default(''),
    /** Optimistic concurrency: the editor sends the version it started from. */
    version: integer('version').notNull().default(1),
    section: text('section'),
    position: integer('position').notNull().default(0),
    source: text('source').notNull().default('editor'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: text('updated_by'),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector('russian', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || regexp_replace(coalesce(html, ''), '<[^>]+>', ' ', 'g'))`,
    ),
  },
  (table) => [
    primaryKey({ columns: [table.server, table.slug] }),
    index('wiki_pages_order_idx').on(table.server, table.position, table.slug),
    index('wiki_pages_section_idx').on(table.server, table.section, table.position),
    index('wiki_pages_search_idx').using('gin', table.searchVector),
  ],
);

export const wikiImages = pgTable('wiki_images', {
  id: text('id').primaryKey(),
  mime: text('mime').notNull(),
  data: bytea('data').notNull(),
});

/**
 * Editor history: one snapshot per save, newest first. Sync and seed imports do
 * not create revisions; the table is trimmed to the latest 50 rows per page.
 */
export const wikiPageRevisions = pgTable(
  'wiki_page_revisions',
  {
    id: serial('id').primaryKey(),
    server: text('server').notNull().default('bisquite'),
    slug: text('slug').notNull(),
    version: integer('version').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    markdown: text('markdown').notNull().default(''),
    html: text('html').notNull().default(''),
    contentHash: text('content_hash').notNull().default(''),
    author: text('author'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.server, table.slug],
      foreignColumns: [wikiPages.server, wikiPages.slug],
    }).onDelete('cascade'),
    index('wiki_page_revisions_page_idx').on(table.server, table.slug, table.createdAt),
  ],
);

/** Old slugs keep working after a rename: the page route answers with a 308. */
export const wikiPageRedirects = pgTable(
  'wiki_page_redirects',
  {
    server: text('server').notNull().default('bisquite'),
    fromSlug: text('from_slug').notNull(),
    toSlug: text('to_slug').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.server, table.fromSlug] })],
);

export type WikiPage = typeof wikiPages.$inferSelect;
export type WikiPageInsert = typeof wikiPages.$inferInsert;
export type WikiPageRevision = typeof wikiPageRevisions.$inferSelect;
export type WikiImage = typeof wikiImages.$inferSelect;

/**
 * Machine translations of a page, one row per locale. The Russian page stays the
 * source of truth; `source_hash` marks a translation as stale after an edit.
 */
export const wikiPageTranslations = pgTable(
  'wiki_page_translations',
  {
    server: text('server').notNull().default('bisquite'),
    slug: text('slug').notNull(),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    html: text('html').notNull(),
    sourceHash: text('source_hash').notNull(),
    translatedAt: timestamp('translated_at', { withTimezone: true }).notNull().defaultNow(),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql`to_tsvector(case when locale = 'en' then 'english'::regconfig else 'russian'::regconfig end, coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || regexp_replace(coalesce(html, ''), '<[^>]+>', ' ', 'g'))`,
    ),
  },
  (table) => [
    primaryKey({ columns: [table.server, table.slug, table.locale] }),
    foreignKey({
      columns: [table.server, table.slug],
      foreignColumns: [wikiPages.server, wikiPages.slug],
    }).onDelete('cascade'),
    index('wiki_page_translations_search_idx').using('gin', table.searchVector),
  ],
);

export type WikiPageTranslation = typeof wikiPageTranslations.$inferSelect;

/** Sidebar group names translated once per server and locale. */
export const wikiSectionTranslations = pgTable(
  'wiki_section_translations',
  {
    server: text('server').notNull().default('bisquite'),
    section: text('section').notNull(),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    translatedAt: timestamp('translated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.server, table.section, table.locale] })],
);
