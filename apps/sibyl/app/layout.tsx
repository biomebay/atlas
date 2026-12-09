import { i18nProvider } from 'fumadocs-ui/i18n';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import {
  SidebarCollapseTrigger,
  SidebarProvider,
  useSidebar,
} from 'fumadocs-ui/layouts/notebook/slots/sidebar';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { Golos_Text } from 'next/font/google';
import { headers } from 'next/headers';
import Script from 'next/script';
import { getViewer } from '@/lib/auth';
import { getServerTree } from '@/lib/content/pages';
import { resolveRoute } from '@/lib/content/default-server';
import { getServers } from '@/lib/content/servers';
import { getLocale } from '@/lib/i18n/locale';
import { buildRootMetadata } from '@/lib/seo/metadata';
import { getServerTheme } from '@/lib/theme';
import { baseOptions, defaultTranslations, translations } from '@/lib/ui/layout';
import { cn } from '@/lib/utils/cn';
import { Footer } from '@/shared/components/app/footer';
import { LocaleSync } from '@/shared/components/app/locale-sync';
import { ReatomProvider } from '@/shared/components/app/reatom-provider';
import { ThemeSync } from '@/shared/components/app/theme-sync';
import { ViewerSync } from '@/shared/components/app/viewer-sync';
import { WikiSidebar } from '@/shared/ui/wiki-sidebar';
import { WikiSidebarTrigger } from '@/shared/ui/wiki-sidebar-trigger';
import './global.css';

/** Same family as minotaur: Golos Text, self-hosted by next/font. */
const golos = Golos_Text({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-golos',
});

export async function generateMetadata() {
  return buildRootMetadata(await getLocale());
}

export const dynamic = 'force-dynamic';

export default async function Layout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();
  const theme = await getServerTheme();
  const viewer = await getViewer();
  const servers = await getServers();

  // root layouts get no route params, the proxy passes the pathname along
  const pathname = (await headers()).get('x-wiki-path') ?? '/';
  const segments = pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  const { server } = resolveRoute(segments, servers);

  const options = baseOptions();

  return (
    <html
      lang={locale}
      className={cn(golos.variable, theme)}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen">
        <Script
          src="https://umami.fasberry.fun/k7.js"
          data-website-id="dd3d8a0c-1c06-4a52-b00d-29ca926d949e"
          data-domains="wiki.fasberry.fun"
          data-exclude-search="true"
          data-exclude-hash="true"
          data-performance="true"
          data-errors="true"
          strategy="afterInteractive"
        />
        {/* Session replay and heatmaps; the dashboard toggles only act once this loads. */}
        <Script
          src="https://umami.fasberry.fun/recorder.js"
          data-website-id="dd3d8a0c-1c06-4a52-b00d-29ca926d949e"
          strategy="afterInteractive"
        />
        <RootProvider
          i18n={i18nProvider(locale === 'ru' ? translations : defaultTranslations)}
          theme={{ enabled: false }}
        >
          <ReatomProvider>
            <LocaleSync locale={locale} />
            <ViewerSync viewer={viewer} />
            <ThemeSync theme={theme} />
            <DocsLayout
              tree={await getServerTree(servers, server, locale)}
              {...options}
              nav={{ ...options.nav, mode: 'top' }}
              slots={{
                ...options.slots,
                sidebar: {
                  provider: SidebarProvider,
                  root: WikiSidebar,
                  trigger: WikiSidebarTrigger,
                  collapseTrigger: SidebarCollapseTrigger,
                  useSidebar,
                },
              }}
              sidebar={{
                collapsible: false,
              }}
            >
              {children}
            </DocsLayout>
            <Footer />
          </ReatomProvider>
        </RootProvider>
      </body>
    </html>
  );
}
