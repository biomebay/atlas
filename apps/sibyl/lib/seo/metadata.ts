import { publicEnv } from '@/lib/env/public';
import {
  DEFAULT_OG_IMAGE,
  OG_SIZE,
  SITE_KEYWORDS,
  SITE_LOCALE,
  SITE_NAME,
  SITE_PUBLISHER,
  SITE_PUBLISHER_URL,
} from '@/lib/seo/site';
import { m } from '@/paraglide/messages';
import type { Locale } from '@/paraglide/runtime';

const absolute = (path: string) => new URL(path, publicEnv.siteUrl).toString();

/** Head tags of the whole site, rendered by the root route. */
export function rootHead(locale: Locale) {
  const description = m['seo.description']({}, { locale });
  const image = absolute(DEFAULT_OG_IMAGE);

  return {
    meta: [
      { title: SITE_NAME },
      { name: 'description', content: description },
      { name: 'keywords', content: SITE_KEYWORDS.join(', ') },
      { name: 'author', content: SITE_PUBLISHER },
      { name: 'creator', content: SITE_PUBLISHER },
      { name: 'publisher', content: SITE_PUBLISHER },
      { name: 'category', content: 'games' },
      { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' },
      { name: 'format-detection', content: 'telephone=no' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:locale', content: SITE_LOCALE },
      { property: 'og:url', content: publicEnv.siteUrl },
      { property: 'og:title', content: SITE_NAME },
      { property: 'og:description', content: description },
      { property: 'og:image', content: image },
      { property: 'og:image:width', content: String(OG_SIZE.width) },
      { property: 'og:image:height', content: String(OG_SIZE.height) },
      { property: 'og:image:alt', content: SITE_NAME },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: SITE_NAME },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },
      { name: 'apple-mobile-web-app-title', content: SITE_PUBLISHER },
    ],
    links: [
      { rel: 'canonical', href: absolute('/') },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' as const },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400..900&display=swap',
      },
      { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
      { rel: 'icon', href: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'shortcut icon', href: '/favicon.ico' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'author', href: SITE_PUBLISHER_URL },
    ],
  };
}

type PageMetaInput = {
  title: string;
  description: string;
  image: string;
  url: string;
  updatedAt: string;
};

/** Head tags of a single wiki page. */
export function pageHead({ title, description, image, url, updatedAt }: PageMetaInput) {
  const pageTitle = `${title} | ${SITE_NAME}`;
  const absoluteImage = absolute(image);
  const absoluteUrl = absolute(url);

  return {
    meta: [
      { title: pageTitle },
      { name: 'description', content: description },
      { property: 'og:type', content: 'article' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:locale', content: SITE_LOCALE },
      { property: 'og:url', content: absoluteUrl },
      { property: 'og:title', content: pageTitle },
      { property: 'og:description', content: description },
      { property: 'og:image', content: absoluteImage },
      { property: 'og:image:width', content: String(OG_SIZE.width) },
      { property: 'og:image:height', content: String(OG_SIZE.height) },
      { property: 'og:image:alt', content: title },
      { property: 'article:modified_time', content: updatedAt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: pageTitle },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: absoluteImage },
      { name: 'robots', content: 'index, follow' },
    ],
    links: [{ rel: 'canonical', href: absoluteUrl }],
  };
}
