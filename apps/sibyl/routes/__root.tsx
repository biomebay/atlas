import '@fontsource-variable/golos-text';
import '@/global.css';
import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router';
import { deserializePageTree } from 'fumadocs-core/source/client';
import { i18nProvider } from 'fumadocs-ui/i18n';
import { RootProvider } from 'fumadocs-ui/provider/tanstack';
import { publicEnv } from '@/lib/env/public';
import { rootHead } from '@/lib/seo/metadata';
import { defaultTranslations, translations } from '@/lib/ui/layout';
import { cn } from '@/lib/utils/cn';
import { loadWikiShell } from '@/functions/wiki';
import { Footer } from '@/shared/components/app/footer';
import { LocaleSync } from '@/shared/components/app/locale-sync';
import { ReatomProvider } from '@/shared/components/app/reatom-provider';
import { ThemeSync } from '@/shared/components/app/theme-sync';
import { ViewerSync } from '@/shared/components/app/viewer-sync';
import { WikiSearchDialog } from '@/shared/ui/search-dialog';
import { WikiHeader } from '@/shared/ui/wiki-header';
import { WikiSidebar } from '@/shared/ui/wiki-sidebar';

export const Route = createRootRoute({
  loader: ({ location }) => loadWikiShell({ data: { pathname: location.pathname } }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'ru';
    const tags = rootHead(locale);

    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        ...tags.meta,
      ],
      links: tags.links,
    };
  },
  component: RootComponent,
});

function RootComponent() {
  const data = Route.useLoaderData();
  const { locale, theme, viewer, currentServer } = data;
  const tree = deserializePageTree(data.tree);
  const siteDomain = new URL(publicEnv.siteUrl).hostname;
  const umamiUrl = publicEnv.umamiUrl.replace(/\/+$/, '');

  return (
    <html
      lang={locale}
      className={cn(theme)}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col">
        {/* Session replay and heatmaps; the dashboard toggles only act once this loads. */}
        <script
          async
          src={`${umamiUrl}/k7.js`}
          data-website-id="dd3d8a0c-1c06-4a52-b00d-29ca926d949e"
          data-domains={siteDomain}
          data-exclude-search="true"
          data-exclude-hash="true"
          data-performance="true"
          data-errors="true"
        />
        <script
          async
          src={`${umamiUrl}/recorder.js`}
          data-website-id="dd3d8a0c-1c06-4a52-b00d-29ca926d949e"
        />
        <RootProvider
          i18n={i18nProvider(locale === 'ru' ? translations : defaultTranslations)}
          theme={{ enabled: false }}
          search={{ enabled: false }}
        >
          <ReatomProvider>
            <LocaleSync locale={locale} />
            <ViewerSync viewer={viewer} />
            <ThemeSync theme={theme} />
            <WikiHeader />
            <div className="wiki-page-grid">
              <WikiSidebar tree={tree} currentServerId={currentServer.id} />
              <Outlet />
            </div>
            <Footer locale={locale} />
            <WikiSearchDialog
              serverName={currentServer.name}
              serverImage={currentServer.image}
            />
          </ReatomProvider>
        </RootProvider>
        <Scripts />
      </body>
    </html>
  );
}
