import { env } from "@/shared/env";
import { usePageContext } from "vike-react/usePageContext";

const OG_LOCALES: Record<string, string> = {
  ru: "ru_RU",
  en: "en_US",
};

export default function HeadDefault() {
  const pageCtx = usePageContext();
  const ogLocale = OG_LOCALES[pageCtx.locale] ?? "ru_RU";
  const appDomain = new URL(env.VITE_APP_URL).hostname;
  const umamiUrl = env.VITE_UMAMI_URL.replace(/\/+$/, "");

  return (
    <>
      <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="shortcut icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      <meta name="apple-mobile-web-app-title" content="Biomebay" />
      <link rel="manifest" href="/site.webmanifest" />
      <link rel="preconnect" href={env.VITE_API_URL} />
      <link rel="preconnect" href={env.VITE_VOLUME_URL} />
      <meta name="keywords" content="biomebay, minecraft, майнкрафт сервер,
      майнкрафт, майнкрафт играть, minecraft play, сервера майнкрафт бесплатно, список серверов майнкрафта,
      полу-ванильные сервера майнкрафта, полуванила майнкрафт, rp сервер майнкрафт, rpg сервер майнкрафт,
      rp rpg сервер майнкрафт, город в майнкрафте сервер, minecraft server, выживание, survival minecraft,
      survival, smp, biomebay project, minecraft biomebay, minecraft server play"/>
      <meta name="author" content="Biomebay Team" />
      <meta name="format-detection" content="email=yes, address=yes, telephone=yes" />
      <meta property="og:locale" content={ogLocale} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Biomebay" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400..900&display=swap"
      />
      <noscript>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400..900&display=swap"
        />
      </noscript>
      <link
        rel="preload"
        href="/fonts/PIXY.ttf"
        as="font"
        type="font/ttf"
        crossOrigin="anonymous"
      />
      <style>
        {`
          @font-face {
            font-family: 'PIXY';
            src: url('/fonts/PIXY.ttf') format('truetype');
            font-display: swap;
          }
        `}
      </style>
      <script
        defer
        src={`${umamiUrl}/k7.js`}
        data-website-id="d9222f29-9944-45f7-a127-72cd13dbb7c7"
        data-domains={appDomain}
        data-exclude-search="true"
        data-exclude-hash="true"
        data-performance="true"
        data-errors="true"
      />
      {/* Session replay and heatmaps; the toggles in the dashboard only act once this loads. */}
      <script
        defer
        src={`${umamiUrl}/recorder.js`}
        data-website-id="d9222f29-9944-45f7-a127-72cd13dbb7c7"
      />
      <script>0</script>
    </>
  );
}
