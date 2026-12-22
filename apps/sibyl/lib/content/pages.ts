import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Folder, Node, Root } from 'fumadocs-core/page-tree';
import { cached } from '@/lib/cache/store';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { sanitizeContent, stripHtml, toMarkdown, withHeadingIds } from '@/lib/content/html';
import { sourceHash } from '@/lib/content/hash';
import { DEFAULT_SERVER, pageUrl, serverDisplayName, type Server } from '@/lib/content/default-server';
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

/** Page in a translation locale; `translationStale` means the source changed. */
export type LocalizedPage = WikiPage & { translationStale?: boolean };

/** Cached rows keep their Date; revive ISO strings defensively. */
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

const cachedListPages = cached('sibyl:pages:list', [CACHE_TAGS.pages, CACHE_TAGS.tree], 60 * 60_000, listPagesUncached);

export const listPages = async (server: string = DEFAULT_SERVER) =>
  revivePages(await cachedListPages(server));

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

const cachedGetPage = cached('wiki:page', [CACHE_TAGS.pages], 60 * 60_000, getPageUncached);

export const getPage = async (server: string = DEFAULT_SERVER, slug: string) =>
  revivePage(await cachedGetPage(server, slug));

/** Stored translation when fresh, otherwise the Russian original. */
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

const cachedLocalizedPage = cached('wiki:localized-page', [CACHE_TAGS.pages], 60 * 60_000, getLocalizedPageImpl);

export const getLocalizedPage = async (
  server: string = DEFAULT_SERVER,
  slug: string,
  locale?: string,
): Promise<LocalizedPage | null> =>
  revivePage(await cachedLocalizedPage(server, slug, locale));

/** All pages in a locale with fresh translations, in one query. */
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

const cachedLocalizedPages = cached('wiki:localized-pages', [CACHE_TAGS.pages], 60 * 60_000, listLocalizedPagesImpl);

export const listLocalizedPages = async (server: string = DEFAULT_SERVER, locale?: string) =>
  revivePages(await cachedLocalizedPages(server, locale));

/** Public URL for a page; the default server has no prefix. */
function treeUrl(server: string, url: string) {
  if (server === DEFAULT_SERVER) return url;
  return url === '/' ? `/${server}` : `/${server}${url}`;
}

/** Section folder carrying its untranslated source name for scope checks. */
type TreeFolder = Folder & { sectionName?: string; serverId?: string };

const sectionOf = (node: Node | undefined): TreeFolder | null =>
  node?.type === 'folder' && (node as TreeFolder).sectionName
    ? (node as TreeFolder)
    : null;

/** Turn separators into collapsible groups and move leading pages into the first group. */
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

const getPageTree = cached('wiki:page-tree', [CACHE_TAGS.pages, CACHE_TAGS.tree], 60 * 60_000, getPageTreeImpl);

/** Wiki-wide sections come once; per-server sections group pages by server. */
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

    // keep the folder even for a single server: the sidebar shows where the section comes from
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
        name: serverDisplayName(server, locale),
        icon: serverIcon(server.image),
        defaultOpen: server.id === current,
        serverId: server.id,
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

/** Sidebar titles of the reading locale: pages and group separators. */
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

  return {
    titles: titles.map((row) => [row.slug, row.title.trim()] as const),
    sections: sections.map((row) => [row.section, row.title.trim()] as const),
  };
}

const getLocalizedNames = cached('wiki:localized-names', [CACHE_TAGS.pages, CACHE_TAGS.tree], 60 * 60_000, loadLocalizedNames);

/** Localized sidebar section title for a page. */
export async function getSectionTitle(
  server: string,
  section: string | null,
  locale?: string,
): Promise<string | null> {
  if (!section) return null;
  if (!locale || locale === 'ru') return section;

  const localized = await getLocalizedNames(server, locale);
  return localized.sections.find(([name]) => name === section)?.[1] ?? section;
}

export type PageNeighbour = { title: string; url: string };

/** Previous and next page in the server tree order. */
export async function getAdjacentPages(
  server: string,
  slug: string,
  locale?: string,
): Promise<{ prev: PageNeighbour | null; next: PageNeighbour | null }> {
  const tree = await getPageTree(server, locale);
  const pages: PageNeighbour[] = [];

  const visit = (nodes: readonly Node[]) => {
    for (const node of nodes) {
      if (node.type === 'page') {
        pages.push({ title: typeof node.name === 'string' ? node.name : slug, url: node.url });
      } else if (node.type === 'folder') {
        if (node.index) {
          pages.push({
            title: typeof node.index.name === 'string' ? node.index.name : slug,
            url: node.index.url,
          });
        }
        visit(node.children);
      }
    }
  };
  visit(tree.children);

  const currentUrl = pageUrl(server, slug);
  const index = pages.findIndex((page) => page.url === currentUrl);
  return {
    prev: index > 0 ? pages[index - 1] : null,
    next: index >= 0 && index < pages.length - 1 ? pages[index + 1] : null,
  };
}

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

/** Update the page with optimistic concurrency and keep a revision snapshot. */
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

    // keep only the newest REVISIONS_KEPT snapshots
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

/** Redirect target for an old slug, or `null`. */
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

/** Stored description, otherwise the start of the plain text. */
export function pageDescription(page: PageRow, limit = 160) {
  const text = page.description?.trim() || pagePlainText(page);
  return text.length > limit ? `${text.slice(0, limit).trimEnd()}...` : text;
}
