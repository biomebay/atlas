import { asc, eq } from 'drizzle-orm';
import { dynamicLoader } from 'fumadocs-core/source';
import { unstable_cache } from 'next/cache';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { database } from '@/lib/db';
import { wikiPages } from '@/lib/db/schema';
import { pageIcon, sectionIcon } from '@/shared/ui/page-icons';

/**
 * Fumadocs source over the database: virtual files are built from `wiki_pages`,
 * so the page tree, breadcrumbs and llms.txt come from the library instead of
 * hand-written code. One loader per server, the file list is cached across
 * requests and invalidated together with the page cache.
 */
async function loadPageFiles(server: string) {
  const db = await database();
  const rows = await db
    .select({
      slug: wikiPages.slug,
      title: wikiPages.title,
      description: wikiPages.description,
      section: wikiPages.section,
      position: wikiPages.position,
    })
    .from(wikiPages)
    .where(eq(wikiPages.server, server))
    .orderBy(asc(wikiPages.position), asc(wikiPages.slug));

  // The tree starts a new group whenever the section changes, so rows are
  // ordered by section first. The section order is the order of its first page
  // by position; pages keep their position inside the group. Interleaved
  // positions (a page inserted in the middle of a section) therefore still
  // group correctly instead of repeating the section headings.
  const sectionOrder = new Map<string, number>();
  for (const row of rows) {
    if (row.section && !sectionOrder.has(row.section)) sectionOrder.set(row.section, sectionOrder.size);
  }

  const ordered = [...rows].sort((a, b) => {
    const sectionA = a.section ? sectionOrder.get(a.section)! : -1;
    const sectionB = b.section ? sectionOrder.get(b.section)! : -1;
    if (sectionA !== sectionB) return sectionA - sectionB;

    return a.position - b.position || a.slug.localeCompare(b.slug);
  });

  const files: {
    type: 'page' | 'meta';
    path: string;
    slugs?: string[];
    data: {
      title?: string;
      description?: string;
      icon?: string;
      pages?: string[];
    };
  }[] = [];
  const meta: string[] = [];
  let current: string | null = null;

  for (const row of ordered) {
    const isRoot = row.slug === '';
    // a meta entry addresses the first path segment of the page
    const name = isRoot ? 'index' : row.slug.split('/')[0];

    files.push({
      type: 'page',
      path: `${name}.mdx`,
      slugs: row.slug ? row.slug.split('/') : [],
      data: { title: row.title, description: row.description, icon: row.slug },
    });

    if (isRoot) {
      meta.push(name);
      continue;
    }

    if (row.section && row.section !== current) {
      current = row.section;
      meta.push(`---${row.section}---`);
    }
    meta.push(name);
  }

  files.push({
    type: 'meta',
    path: 'meta.json',
    data: { title: 'Biomebay Wiki', pages: meta },
  });

  return files;
}

const getPageFiles = unstable_cache(loadPageFiles, ['wiki:page-files'], {
  tags: [CACHE_TAGS.pages, CACHE_TAGS.tree],
  revalidate: 60 * 60,
});

function createSource(server: string) {
  return dynamicLoader(
    {
      cache: 'memory',
      staleTime: 1000,
      files: () => getPageFiles(server),
    },
    {
      baseUrl: '/',
      // page icons are keyed by slug, group icons by a `section:` prefix
      icon: (name) =>
        name?.startsWith('section:')
          ? sectionIcon(name.slice('section:'.length))
          : pageIcon(name ?? ''),
      pageTree: {
        transformers: [
          // group headings keep their icon, the page tree itself has none for separators
          {
            separator: (node) => ({
              ...node,
              icon: typeof node.name === 'string' ? `section:${node.name}` : undefined,
            }),
          },
        ],
      },
    },
  );
}

type Source = ReturnType<typeof createSource>;

const globalSources = globalThis as { __wikiSources?: Map<string, Source> };

export function getSource(server: string = DEFAULT_SERVER) {
  const sources = (globalSources.__wikiSources ??= new Map());
  let source = sources.get(server);
  if (!source) {
    source = createSource(server);
    sources.set(server, source);
  }
  return source;
}

/**
 * The fumadocs loader keeps its own short-lived tree in memory. After an edit or
 * a sync the caller drops it, so the next render reads the revalidated file list
 * instead of waiting for the one-second `staleTime`.
 */
export function resetSources() {
  globalSources.__wikiSources = new Map();
}
