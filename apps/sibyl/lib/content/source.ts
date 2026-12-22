import { asc, eq } from 'drizzle-orm';
import { dynamicLoader } from 'fumadocs-core/source';
import { cached } from '@/lib/cache/store';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { database } from '@/lib/db';
import { wikiPages } from '@/lib/db/schema';
import { pageIcon, sectionIcon } from '@/shared/ui/page-icons';

/** Fumadocs source over `wiki_pages`; one loader per server, cached with the page cache. */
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

  // Order by section (in order of its first page), then position inside the section.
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
    // meta addresses the first path segment of the page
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

const getPageFiles = cached('wiki:page-files', [CACHE_TAGS.pages, CACHE_TAGS.tree], 60 * 60_000, loadPageFiles);

function createSource(server: string) {
  return dynamicLoader(
    {
      cache: 'memory',
      staleTime: 1000,
      files: () => getPageFiles(server),
    },
    {
      baseUrl: '/',
      // page icons are keyed by slug, section icons by `section:`
      icon: (name) =>
        name?.startsWith('section:')
          ? sectionIcon(name.slice('section:'.length))
          : pageIcon(name ?? ''),
      pageTree: {
        transformers: [
          // keep the icon on group headings instead of separators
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

/** Drop the loader's short-lived tree so the next render re-reads the file list. */
export function resetSources() {
  globalSources.__wikiSources = new Map();
}
