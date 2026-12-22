import { createServerFn } from '@tanstack/react-start';
import type { SerializedPageTree } from 'fumadocs-core/source/client';
import { getAccess, getViewer, type Viewer } from '@/lib/auth';
import { getRouteContext } from '@/lib/content/context';
import { DEFAULT_SERVER, pageUrl, serverDisplayName } from '@/lib/content/default-server';
import { stripHtml } from '@/lib/content/html';
import { getSource } from '@/lib/content/source';
import {
  getAdjacentPages,
  getLocalizedPage,
  getPage,
  type LocalizedPage,
  getRedirect,
  getSectionTitle,
  getServerTree,
  pageDescription,
  renderPageHtml,
} from '@/lib/content/pages';
import { getPageImageUrl, getPageMarkdownUrl } from '@/lib/content/routes';
import { publicEnv } from '@/lib/env/public';
import { articleJsonLd, homeJsonLd, serializeJsonLd } from '@/lib/seo/jsonld';
import { DEFAULT_OG_IMAGE } from '@/lib/seo/site';
import { getServerTheme, type Theme } from '@/lib/theme';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

export type WikiMeta = {
  title: string;
  description: string;
  image: string;
  url: string;
  updatedAt: string;
};

export type WikiLink = { title: string; url: string };

export type WikiServer = {
  id: string;
  name: string;
  image: string | null;
  mapUrl: string | null;
};

export type WikiPageData = {
  server: string;
  serverName: string;
  serverImage: string | null;
  serverMapUrl: string | null;
  defaultServerName: string;
  slug: string;
  locale: Locale;
  meta: WikiMeta;
} & (
  | {
      kind: 'empty';
      name: string;
      jsonLd: null;
    }
  | {
      kind: 'page';
      version: number;
      title: string;
      description: string;
      html: string;
      toc: { title: string; url: string; depth: number }[];
      translationStale?: boolean;
      editSource: { title: string; description: string; html: string };
      markdownUrl: string;
      canEdit: boolean;
      jsonLd: string;
      sectionName: string | null;
      readingMinutes: number;
      prev: WikiLink | null;
      next: WikiLink | null;
    }
);

export type WikiPageResult =
  | { kind: 'redirect'; href: string }
  | { kind: 'not-found' }
  | WikiPageData;

export type WikiShellData = {
  locale: Locale;
  theme: Theme;
  viewer: Viewer | null;
  tree: SerializedPageTree;
  currentServer: WikiServer;
};

export const loadWikiShell = createServerFn({ method: 'GET' })
  .validator((data: { pathname: string }) => data)
  .handler(async ({ data }): Promise<WikiShellData> => {
    const [{ server, servers, locale }, theme, viewer] = await Promise.all([
      getRouteContext(data.pathname),
      getServerTheme(),
      getViewer(),
    ]);
    const loader = await getSource(DEFAULT_SERVER).get();
    const tree = await getServerTree(servers, server, locale);
    const serverInfo = servers.find((item) => item.id === server);

    return {
      locale,
      theme,
      viewer,
      tree: await loader.serializePageTree(tree),
      currentServer: {
        id: server,
        name: serverInfo ? serverDisplayName(serverInfo, locale) : server,
        image: serverInfo?.image ?? null,
        mapUrl: serverInfo?.mapUrl ?? null,
      },
    };
  });

export const loadWikiPage = createServerFn({ method: 'GET' })
  .validator((data: { pathname: string }) => data)
  .handler(async ({ data }): Promise<WikiPageResult> => {
    const { servers, server, slug, locale } = await getRouteContext(data.pathname);
    const source = await getPage(server, slug);
    const serverInfo = servers.find((item) => item.id === server);
    const serverName = serverInfo ? serverDisplayName(serverInfo, locale) : server;
    const defaultInfo = servers.find((item) => item.id === DEFAULT_SERVER);
    const defaultServerName = defaultInfo
      ? serverDisplayName(defaultInfo, locale)
      : DEFAULT_SERVER;
    const base = {
      server,
      serverName,
      serverImage: serverInfo?.image ?? null,
      serverMapUrl: serverInfo?.mapUrl ?? null,
      defaultServerName,
      slug,
      locale,
    };

    if (!source) {
      if (slug !== '') {
        const target = await getRedirect(server, slug);
        if (target) return { kind: 'redirect', href: pageUrl(server, target) };
        return { kind: 'not-found' };
      }

      return {
        ...base,
        kind: 'empty',
        name: serverName,
        meta: {
          title: serverName,
          description: m['server.empty.description']({ name: serverName }, { locale }),
          image: DEFAULT_OG_IMAGE,
          url: pageUrl(server, slug),
          updatedAt: new Date().toISOString(),
        },
        jsonLd: null,
      };
    }

    const page: LocalizedPage = (await getLocalizedPage(server, slug, locale)) ?? source;
    const { html, toc } = renderPageHtml(page);
    const markdownUrl = getPageMarkdownUrl(server, slug).url;
    const canEdit = Boolean((await getAccess())?.canEdit);
    const url = `${publicEnv.siteUrl}${pageUrl(server, slug)}`;
    const description = pageDescription(page);
    const image = `${publicEnv.siteUrl}${getPageImageUrl(server, slug).url}`;
    const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.ceil(words / 180));
    const [sectionName, adjacent] = await Promise.all([
      getSectionTitle(server, page.section, locale),
      getAdjacentPages(server, slug, locale),
    ]);

    const jsonLd =
      slug === '' && server === DEFAULT_SERVER
        ? homeJsonLd(description)
        : articleJsonLd({
            title: page.title,
            description,
            url,
            image,
            updatedAt: page.updatedAt,
          });

    return {
      ...base,
      kind: 'page',
      version: source.version,
      title: page.title,
      description: page.description,
      html,
      toc,
      translationStale: page.translationStale,
      sectionName,
      readingMinutes,
      prev: adjacent.prev,
      next: adjacent.next,
      editSource: {
        title: source.title,
        description: source.description,
        html: source.html,
      },
      markdownUrl,
      canEdit,
      meta: {
        title: page.title,
        description,
        image: getPageImageUrl(server, slug).url,
        url: pageUrl(server, slug),
        updatedAt: page.updatedAt.toISOString(),
      },
      jsonLd: serializeJsonLd(jsonLd),
    };
  });
