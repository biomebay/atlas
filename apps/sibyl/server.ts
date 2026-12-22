import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server';
import { messageOf, sendAlert, installProcessHandlers } from '@repo/shared/notify/alerts';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { docsContentRoute } from '@/lib/content/routes';
import { detectLocale, LOCALE_COOKIE } from '@/lib/i18n/locale';
import { isLocale } from '@/paraglide/runtime';

installProcessHandlers('sibyl');

const { rewrite: rewriteMarkdown } = rewritePath(
  '{/*path}',
  `${docsContentRoute}{/*path}/content.md`,
);

// service routes and dev/build assets, leave them alone
const INTERNAL_PREFIXES = ['/_build', '/@', '/api', '/llms', '/og'];
const STATIC_ASSET = /\.(?:svg|png|jpg|jpeg|webp|gif|ico|woff2?|js|css|map)$/i;
const YEAR = 60 * 60 * 24 * 365;
const LEGACY_PREFIXES = ['/docs/wiki', '/docs', '/edit'];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
} as const;

const startHandler = createStartHandler(defaultStreamHandler);

/** Remember the language for the next visit, the same cookie the server reads. */
function withLocale(request: Request, response: Response): Response {
  const cookie = request.headers.get('cookie');
  const current = cookie?.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`))?.[1];
  if (isLocale(current)) return response;

  const headers = new Headers(response.headers);
  headers.append(
    'Set-Cookie',
    `${LOCALE_COOKIE}=${detectLocale(request.headers.get('accept-language'))}; Path=/; Max-Age=${YEAR}; SameSite=Lax`,
  );

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function redirectTo(url: URL): Response {
  return new Response(null, { status: 308, headers: { Location: url.toString() } });
}

async function rewritten(request: Request, url: URL, varyAccept = false): Promise<Response> {
  const response = await startHandler(new Request(url, request));
  if (!varyAccept) return response;
  const withVary = new Response(response.body, response);
  withVary.headers.append('Vary', 'Accept');
  return withVary;
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;

  // the wiki moved from /docs/wiki/* and /edit/* to the domain root
  for (const prefix of LEGACY_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      const target = new URL(url);
      target.pathname = pathname.slice(prefix.length) || '/';
      return redirectTo(target);
    }
  }

  // the default server has no prefix, so /bisquite/armor is the same page as /armor
  if (pathname === `/${DEFAULT_SERVER}` || pathname.startsWith(`/${DEFAULT_SERVER}/`)) {
    const target = new URL(url);
    target.pathname = pathname.slice(`/${DEFAULT_SERVER}`.length) || '/';
    return redirectTo(target);
  }

  if (
    INTERNAL_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    STATIC_ASSET.test(pathname)
  ) {
    return startHandler(request);
  }

  // /boosts.md -> markdown version of the page
  if (pathname.endsWith('.md')) {
    const target = pathname.slice(0, -'.md'.length) || '/';
    const result = rewriteMarkdown(target);
    if (result) {
      return withLocale(request, await rewritten(request, new URL(result, url)));
    }
    return withLocale(request, await startHandler(request));
  }

  // a request with Accept: text/plain returns markdown instead of HTML
  if (isMarkdownPreferred(request)) {
    const result = rewriteMarkdown(pathname);
    if (result) {
      return withLocale(request, await rewritten(request, new URL(result, url), true));
    }
  }

  return withLocale(request, await startHandler(request));
}

export default createServerEntry({
  async fetch(request) {
    try {
      return withSecurityHeaders(await handle(request));
    } catch (error) {
      console.error('[sibyl] request failed:', error);
      if (process.env.ALERT_URL && process.env.ALERT_KEY) {
        void sendAlert({
          from: 'sibyl',
          severity: 'warning',
          message: `http ${request.method} ${new URL(request.url).pathname}: ${messageOf(error)}`,
        });
      }
      return withSecurityHeaders(new Response('Internal Server Error', { status: 500 }));
    }
  },
});
