import { createFileRoute } from '@tanstack/react-router';
import { loadWikiPage } from '@/functions/wiki';
import { WikiError } from '@/shared/components/app/error';
import { WikiNotFound } from '@/shared/components/app/not-found';
import { resolveWikiResult, wikiHead, WikiRouteComponent } from './-wiki-route';

export const Route = createFileRoute('/$')({
  loader: async ({ location }) =>
    resolveWikiResult(await loadWikiPage({ data: { pathname: location.pathname } })),
  head: ({ loaderData }) => wikiHead(loaderData),
  component: function CatchAllPage() {
    const data = Route.useLoaderData();
    return <WikiRouteComponent data={data} />;
  },
  notFoundComponent: WikiNotFound,
  errorComponent: WikiError,
});
