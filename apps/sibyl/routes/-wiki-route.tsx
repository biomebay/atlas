import { notFound, redirect } from '@tanstack/react-router';
import { pageHead } from '@/lib/seo/metadata';
import type { WikiPageData, WikiPageResult } from '@/functions/wiki';
import { WikiPageView } from '@/shared/components/wiki/wiki-page-view';

export function resolveWikiResult(result: WikiPageResult): WikiPageData {
  if (result.kind === 'redirect') {
    throw redirect({ href: result.href, statusCode: 308 });
  }
  if (result.kind === 'not-found') throw notFound();
  return result;
}

export function wikiHead(data: WikiPageData | undefined) {
  return data ? pageHead(data.meta) : {};
}

export function WikiRouteComponent({ data }: { data: WikiPageData }) {
  return <WikiPageView data={data} />;
}
