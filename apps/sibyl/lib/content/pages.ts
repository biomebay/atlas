import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Folder, Node, Root } from 'fumadocs-core/page-tree';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { sanitizeContent, stripHtml, toMarkdown, withHeadingIds } from '@/lib/content/html';
import { sourceHash } from '@/lib/content/hash';
import { DEFAULT_SERVER, type Server } from '@/lib/content/default-server';
import { SERVER_SECTIONS } from '@/lib/content/sections';
import { getSource } from '@/lib/content/source';
import { database } from '@/lib/db';
import {
  type WikiPage,
  type WikiPageRevision,
  wikiPageRedirects,
  wikiPageRevisions,
  wikiPageTranslations,
  wikiPages,
  wikiSectionTranslations,
} from '@/lib/db/schema';
import { getTranslation, isTranslationLocale } from '@/lib/i18n/translations';
import { serverIcon } from '@/shared/ui/page-icons';

export type PageRow = WikiPage;

/** A page in a translation locale; stale means the Russian source changed. */
export type LocalizedPage = WikiPage & { translationStale?: boolean };

/**
 * `unstable_cache` stores JSON, so a cached row comes back with an ISO string
 * instead of a `Date`. Revive it at the cache boundary.
 */
type CachedPage = Omit<WikiPage, 'updatedAt'> & { updatedAt: Date | string };

function revivePage<T extends CachedPage>(page: T | null): T | null {
  if (!page) return null;
  return { ...page, updatedAt: new Date(page.updatedAt) } as T;
}

function revivePages<T extends CachedPage>(pages: T[]): T[] {
  return pages.map((page) => revivePage(page) as T);
}

async function listPagesUncached(server: string = DEFAULT_SERVER): Promise<WikiPage[]> {
  const db = await database();
  return db
    .select()
    .from(wikiPages)
    .where(eq(wikiPages.server, server))
    .orderBy(asc(wikiPages.position), asc(wikiPages.slug));
}

const cachedListPages = unstable_cache(listPagesUncached, ['sibyl:pages:list'], {
  tags: [CACHE_TAGS.pages, CACHE_TAGS.tree],
  revalidate: 60 * 60,
});

/** One list per request: page, metadata and the search route share it. */
export const listPages = cache(async (server: string = DEFAULT_SERVER) =>
  revivePages(await cachedListPages(server)),
);

async function getPageUncached(
  server: string = DEFAULT_SERVER,
  slug: string,
): Promise<WikiPage | null> {
  const db = await database();
  const [row] = await db
    .select()
    .from(wikiPages)
    .where(and(eq(wikiPages.server, server), eq(wikiPages.slug, slug)))
    .limit(1);
  return row ?? null;
}

const cachedGetPage = unstable_cache(getPageUncached, ['wiki:page'], {
  tags: [CACHE_TAGS.pages],
  revalidate: 60 * 60,
});

export const getPage = cache(async (server: string = DEFAULT_SERVER, slug: string) =>
  revivePage(await cachedGetPage(server, slug)),
);

/**
 * Page in the requested locale: the stored translation when it is still up to date,
 * the Russian original otherwise.
 */
async function getLocalizedPageImpl(
  server: string = DEFAULT_SERVER,
  slug: string,
  locale?: string,
): Promise<LocalizedPage | null> {
  const page = await getPageUncached(server, slug);
  if (!page || !locale || !isTranslationLocale(locale)) return page;

  const translation = await getTranslation(server, page.slug, locale);
  const hash = page.contentHash || sourceHash(page);
  if (!translation || translation.sourceHash !== hash) {
    return { ...page, translationStale: true };
  }

  return {
    ...page,
    title: translation.title,
    description: translation.description,
    html: translation.html,
    translationStale: false,
  };
}

const cachedLocalizedPage = unstable_cache(getLocalizedPageImpl, ['wiki:localized-page'], {
  tags: [CACHE_TAGS.pages],
  revalidate: 60 * 60,
});

export const getLocalizedPage = cache(
  async (
    server: string = DEFAULT_SERVER,
    slug: string,
    locale?: string,
  ): Promise<LocalizedPage | null> =>
    revivePage(await cachedLocalizedPage(server, slug, locale)),
);

/**
 * Every page in the requested locale: the same freshness rule as `getLocalizedPage`,
 * but one query for all translations, so the search index does not go page by page.
 */
async function listLocalizedPagesImpl(
  server: string = DEFAULT_SERVER,
  locale?: string,
): Promise<WikiPage[]> {
  const pages = await listPagesUncached(server);
  if (!locale || !isTranslationLocale(locale)) return pages;

  const db = await database();
  const translations = await db
    .select()
    .from(wikiPageTranslations)
    .where(
      and(eq(wikiPageTranslations.server, server), eq(wikiPageTranslations.locale, locale)),
    );
  const bySlug = new Map(translations.map((row) => [row.slug, row]));

  return pages.map((page) => {
    const translation = bySlug.get(page.slug);
    const hash = page.contentHash || sourceHash(page);
    if (!translation || translation.sourceHash !== hash) return page;

    return {
      ...page,
      title: translation.title.trim(),
      description: translation.description.trim(),
      html: translation.html,
    };
  });
}

const cachedLocalizedPages = unstable_cache(listLocalizedPagesImpl, ['wiki:localized-pages'], {
  tags: [CACHE_TAGS.pages],
  revalidate: 60 * 60,
});

export const listLocalizedPages = cache(
  async (server: string = DEFAULT_SERVER, locale?: string) =>
    revivePages(await cachedLocalizedPages(server, locale)),
);

/** Public URL for the page on its server, the default server has no prefix. */
function treeUrl(server: string, url: string) {
  if (server === DEFAULT_SERVER) return url;
  return url === '/' ? `/${server}` : `/${server}${url}`;
}

/** A section folder keeps its source (untranslated) name for scope checks. */
type TreeFolder = Folder & { sectionName?: string };

const sectionOf = (node: Node | undefined): TreeFolder | null =>
  node?.type === 'folder' && (node as TreeFolder).sectionName
    ? (node as TreeFolder)
    : null;

/**
 * Sections come from the source as flat separators. Turn every separator into a
 * collapsible group with its source name kept as `sectionName`, and move pages before
 * the first section (the server overview) into it when that section is wiki-wide.
 */
function groupSections(nodes: Node[]): Node[] {
  const groups: Node[] = [];
  const leading: Node[] = [];
  let current: (Folder & { sectionName: string }) | null = null;

  for (const node of nodes) {
    if (node.type === 'separator') {
      current = {
        type: 'folder',
        name: node.name,
        icon: node.icon,
        collapsible: true,
        defaultOpen: true,
        sectionName: typeof node.name === 'string' ? node.name : '',
        children: [],
      };
      groups.push(current);
      continue;
    }

    if (current) current.children.push(node);
    else leading.push(node);
  }

  const first = sectionOf(groups[0]);
  if (leading.length > 0) {
    if (first && !SERVER_SECTIONS.has(first.sectionName ?? '')) {
      first.children.unshift(...leading);
    } else {
      groups.unshift(...leading);
    }
  }

  return groups;
}

/** The sidebar tree comes from the fumadocs source, which reads the same rows. */
async function getPageTreeImpl(
  server: string = DEFAULT_SERVER,
  locale?: string,
): Promise<Root> {
  const tree = (await getSource(server).get()).pageTree as Root;
  const localized = locale && locale !== 'ru' ? await getLocalizedNames(server, locale) : null;
  const titles = localized ? new Map(localized.titles) : null;
  const sections = localized ? new Map(localized.sections) : null;

  const children = tree.children.map((node) => {
    if (node.type === 'page') {
      const slug = node.url === '/' ? '' : node.url.replace(/^\//, '');
      const translated = titles?.get(slug);
      return {
        ...node,
        name: translated ?? node.name,
        url: treeUrl(server, node.url),
      };
    }

    if (node.type === 'folder') {
      return {
        ...node,
        children: node.children.map((child) =>
          child.type === 'page' ? { ...child, url: treeUrl(server, child.url) } : child,
        ),
        ...(node.index ? { index: { ...node.index, url: treeUrl(server, node.index.url) } } : {}),
      };
    }

    return node;
  });

  const grouped = groupSections(children).map((node) => {
    const folder = sectionOf(node);
    if (!folder) return node;

    const translated = sections?.get(folder.sectionName ?? '');
    return translated ? { ...folder, name: translated } : node;
  });

  return { ...tree, children: grouped };
}

const getPageTree = cache(getPageTreeImpl);

/**
 * Sidebar for the whole wiki. Wiki-wide sections ("С чего начать", "Аккаунт") come once,
 * from the default server; a server-scoped section ("Аспекты игры") collects every
 * server's pages and groups them by server when there is more than one.
 */
export async function getServerTree(
  servers: readonly Server[],
  current: string,
  locale?: string,
): Promise<Root> {
  const trees = await Promise.all(
    servers.map(async (server) => ({ server, tree: await getPageTree(server.id, locale) })),
  );

  const base = trees.find(({ server }) => server.id === DEFAULT_SERVER)?.tree ?? trees[0]?.tree;
  if (!base) throw new Error('no servers configured');

  const sectionNames = new Set<string>();
  for (const { tree } of trees) {
    for (const node of tree.children) {
      const folder = sectionOf(node);
      if (folder && SERVER_SECTIONS.has(folder.sectionName ?? '')) {
        sectionNames.add(folder.sectionName as string);
      }
    }
  }

  const mergeSection = (name: string, fallback?: TreeFolder): Node => {
    const perServer = trees
      .map(({ server, tree }) => ({
        server,
        folder: tree.children.map(sectionOf).find((folder) => folder?.sectionName === name),
      }))
      .filter((item): item is { server: Server; folder: TreeFolder } => Boolean(item.folder));

    // every server keeps its own folder, even when it is the only one with pages:
    // the sidebar should show where the section comes from
    if (perServer.length === 0 && fallback) return fallback;

    return {
      type: 'folder',
      name: fallback?.name ?? name,
      icon: fallback?.icon,
      collapsible: true,
      defaultOpen: true,
      sectionName: name,
      children: perServer.map(({ server, folder }) => ({
        type: 'folder' as const,
        name: server.name,
        icon: serverIcon(server.image),
        defaultOpen: server.id === current,
        children: folder.children,
      })),
    } as TreeFolder;
  };

  const children = base.children.map((node) => {
    const folder = sectionOf(node);
    if (folder && SERVER_SECTIONS.has(folder.sectionName ?? '')) {
      return mergeSection(folder.sectionName as string, folder);
    }
    return node;
  });

  for (const name of sectionNames) {
    const placed = children.some((node) => sectionOf(node)?.sectionName === name);
    if (!placed) children.push(mergeSection(name));
  }

  return { ...base, children };
}

/** Sidebar titles of the reading locale, pages and group separators. */
async function loadLocalizedNames(server: string, locale: string) {
  const db = await database();
  const [titles, sections] = await Promise.all([
    db
      .select({ title: wikiPageTranslations.title, slug: wikiPageTranslations.slug })
      .from(wikiPageTranslations)
      .where(
        and(
          eq(wikiPageTranslations.server, server),
          eq(wikiPageTranslations.locale, locale),
        ),
      ),
    db
      .select({ section: wikiSectionTranslations.section, title: wikiSectionTranslations.title })
      .from(wikiSectionTranslations)
      .where(
        and(
          eq(wikiSectionTranslations.server, server),
          eq(wikiSectionTranslations.locale, locale),
        ),
      ),
  ]);

  // tuples instead of Maps: the result is cached as plain JSON
  return {
    titles: titles.map((row) => [row.slug, row.title.trim()] as const),
    sections: sections.map((row) => [row.section, row.title.trim()] as const),
  };
}

const getLocalizedNames = unstable_cache(loadLocalizedNames, ['wiki:localized-names'], {
  tags: [CACHE_TAGS.pages, CACHE_TAGS.tree],
  revalidate: 60 * 60,
});

export function renderPageHtml(page: PageRow) {
  return withHeadingIds(page.html);
}

export type PageInput = {
  title: string;
  description: string;
  html: string;
};

export type SaveResult =
  | { ok: true; page: WikiPage }
  | { ok: false; reason: 'not-found' | 'conflict' };

const REVISIONS_KEPT = 50;

/**
 * Updates the page and writes a revision. The editor sends the version it
 * started from, so a second editor saving at the same time gets a conflict
 * instead of silently overwriting the first save.
 */
export async function savePage(
  server: string,
  slug: string,
  input: PageInput,
  author: string,
  expectedVersion?: number,
): Promise<SaveResult> {
  const db = await database();
  const html = sanitizeContent(input.html);
  const markdown = toMarkdown(html);
  const contentHash = sourceHash({ title: input.title, description: input.description, html });

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ version: wikiPages.version })
      .from(wikiPages)
      .where(and(eq(wikiPages.server, server), eq(wikiPages.slug, slug)))
      .limit(1);

    if (!existing) return { ok: false, reason: 'not-found' };
    if (expectedVersion !== undefined && existing.version !== expectedVersion) {
      return { ok: false, reason: 'conflict' };
    }

    const [updated] = await tx
      .update(wikiPages)
      .set({
        title: input.title,
        description: input.description,
        html,
        markdown,
        contentHash,
        version: existing.version + 1,
        source: 'editor',
        updatedAt: new Date(),
        updatedBy: author,
      })
      .where(
        and(
          eq(wikiPages.server, server),
          eq(wikiPages.slug, slug),
          eq(wikiPages.version, existing.version),
        ),
      )
      .returning();

    if (!updated) return { ok: false, reason: 'conflict' };

    await tx.insert(wikiPageRevisions).values({
      server,
      slug,
      version: updated.version,
      title: updated.title,
      description: updated.description,
      markdown,
      html,
      contentHash,
      author,
    });

    // keep the history bounded, the newest snapshots win
    await tx.execute(sql`
      delete from ${wikiPageRevisions}
      where ${wikiPageRevisions.server} = ${server}
        and ${wikiPageRevisions.slug} = ${slug}
        and ${wikiPageRevisions.id} not in (
          select id from ${wikiPageRevisions}
          where server = ${server} and slug = ${slug}
          order by created_at desc
          limit ${REVISIONS_KEPT}
        )
    `);

    return { ok: true, page: updated };
  });
}

export type RevisionSummary = Pick<
  WikiPageRevision,
  'id' | 'version' | 'title' | 'author' | 'createdAt'
>;

/** Newest editor saves first, without the article body. */
export async function listRevisions(
  server: string,
  slug: string,
  limit = REVISIONS_KEPT,
): Promise<RevisionSummary[]> {
  const db = await database();
  return db
    .select({
      id: wikiPageRevisions.id,
      version: wikiPageRevisions.version,
      title: wikiPageRevisions.title,
      author: wikiPageRevisions.author,
      createdAt: wikiPageRevisions.createdAt,
    })
    .from(wikiPageRevisions)
    .where(and(eq(wikiPageRevisions.server, server), eq(wikiPageRevisions.slug, slug)))
    .orderBy(desc(wikiPageRevisions.createdAt))
    .limit(limit);
}

export async function getRevision(
  server: string,
  slug: string,
  id: number,
): Promise<WikiPageRevision | null> {
  const db = await database();
  const [row] = await db
    .select()
    .from(wikiPageRevisions)
    .where(
      and(
        eq(wikiPageRevisions.server, server),
        eq(wikiPageRevisions.slug, slug),
        eq(wikiPageRevisions.id, id),
      ),
    )
    .limit(1);

  return row ?? null;
}

/** Old slug of a renamed page, `null` when there is no redirect. */
export async function getRedirect(server: string, slug: string): Promise<string | null> {
  const db = await database();
  const [row] = await db
    .select({ toSlug: wikiPageRedirects.toSlug })
    .from(wikiPageRedirects)
    .where(and(eq(wikiPageRedirects.server, server), eq(wikiPageRedirects.fromSlug, slug)))
    .limit(1);

  return row?.toSlug ?? null;
}

export function pagePlainText(page: PageRow) {
  return stripHtml(page.html);
}

/** Meta description: the stored one, otherwise the first characters of the text. */
export function pageDescription(page: PageRow, limit = 160) {
  const text = page.description?.trim() || pagePlainText(page);
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}...` : text;
}
