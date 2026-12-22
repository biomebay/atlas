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
 * Wiki content, one page per server. This file is loaded directly by Node scripts,
 * so `bisquite` is repeated instead of imported from `lib/content/default-server.ts`.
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
    /** Source hash at write time; translation staleness check. */
    contentHash: text('content_hash').notNull().default(''),
    /** Optimistic concurrency version. */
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

/** Editor revisions: one per save, trimmed to the latest 50 per page. */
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

/** Old slug redirects (308) after a rename. */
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

/** Machine translations; `source_hash` marks a translation stale after an edit. */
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

/** Translated sidebar group names. */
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
