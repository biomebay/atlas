import { i18nProvider } from 'fumadocs-ui/i18n';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import {
  SidebarCollapseTrigger,
  SidebarProvider,
  useSidebar,
} from 'fumadocs-ui/layouts/notebook/slots/sidebar';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { Golos_Text } from 'next/font/google';
import Script from 'next/script';
import { getViewer } from '@/lib/auth';
import { getRouteContext } from '@/lib/content/context';
import { getServerTree } from '@/lib/content/pages';
import { buildRootMetadata } from '@/lib/seo/metadata';
import { getServerTheme } from '@/lib/theme';
import { publicEnv } from '@/lib/env/public';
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
  const { locale } = await getRouteContext();
  return buildRootMetadata(locale);
}

export const dynamic = 'force-dynamic';

export default async function Layout({ children }: LayoutProps<'/'>) {
  const [{ locale, server, servers }, theme, viewer] = await Promise.all([
    getRouteContext(),
    getServerTheme(),
    getViewer(),
  ]);

  const options = baseOptions();
  const siteDomain = new URL(publicEnv.siteUrl).hostname;
  const umamiUrl = publicEnv.umamiUrl.replace(/\/+$/, '');

  return (
    <html
      lang={locale}
      className={cn(golos.variable, theme)}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen">
        <Script
          src={`${umamiUrl}/k7.js`}
          data-website-id="dd3d8a0c-1c06-4a52-b00d-29ca926d949e"
          data-domains={siteDomain}
          data-exclude-search="true"
          data-exclude-hash="true"
          data-performance="true"
          data-errors="true"
          strategy="afterInteractive"
        />
        {/* Session replay and heatmaps; the dashboard toggles only act once this loads. */}
        <Script
          src={`${umamiUrl}/recorder.js`}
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
