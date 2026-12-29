import fs from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { createFileRoute } from '@tanstack/react-router';
import satori from 'satori';
import { resolveRoute } from '@/lib/content/default-server';
import { getPage, pageDescription } from '@/lib/content/pages';
import { getServers } from '@/lib/content/servers';
import { publicEnv } from '@/lib/env/public';

const plain = (value: string) =>
  value
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

const WIDTH = 1200;
const HEIGHT = 630;
const BRAND = '#4ade80';
const SITE_HOST = new URL(publicEnv.siteUrl).hostname;

let hero: Promise<string | null> | null = null;
let fonts: Promise<{ name: string; data: Buffer; weight: 400; style: 'normal' }[]> | null = null;

const cards = new Map<string, { key: string; png: Buffer }>();
const CARD_CACHE_LIMIT = 64;

const cardCacheKey = (page: { updatedAt: Date; title: string }) =>
  `${page.updatedAt.toISOString()}|${page.title}`;

async function readAsset(...parts: string[]) {
  for (const base of [path.join(process.cwd(), 'public'), path.join(process.cwd(), '.output', 'public')]) {
    try {
      return await fs.readFile(path.join(base, ...parts));
    } catch {
      // try the other output layout
    }
  }
  throw new Error(`missing asset: ${parts.join('/')}`);
}

async function loadHero() {
  const bytes = await readAsset('og-bg.jpg').catch(() => null);
  return bytes ? `data:image/jpeg;base64,${bytes.toString('base64')}` : null;
}

async function loadFonts() {
  // Satori needs raw font files; the UI itself loads Golos Text from Google Fonts.
  const [cyrillic, latin] = await Promise.all([
    readAsset('fonts', 'golos-text-cyrillic.woff2'),
    readAsset('fonts', 'golos-text-latin.woff2'),
  ]);
  return [
    { name: 'Golos Text', data: cyrillic, weight: 400 as const, style: 'normal' as const },
    { name: 'Golos Text', data: latin, weight: 400 as const, style: 'normal' as const },
  ];
}

function segmentsOf(pathname: string) {
  const prefix = '/og/docs/';
  const rest = pathname.startsWith(prefix) ? pathname.slice(prefix.length) : '';
  const parts = rest.split('/').filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  return parts.at(-1) === 'image.png' ? parts.slice(0, -1) : parts;
}

export const Route = createFileRoute('/og/docs/$')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const pathname = new URL(request.url).pathname;
        const { server, slug } = resolveRoute(segmentsOf(pathname), await getServers());
        const page = await getPage(server, slug);
        if (!page) return new Response('Not Found', { status: 404 });

        const headers = {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        };

        const key = `${server}:${cardCacheKey(page)}`;
        const cached = cards.get(key);
        if (cached?.key === key) {
          return new Response(new Uint8Array(cached.png), { headers });
        }

        hero ??= loadHero();
        fonts ??= loadFonts();
        const [background, loadedFonts] = await Promise.all([hero, fonts]);

        const svg = await satori(
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              height: '100%',
              position: 'relative',
              backgroundColor: '#0a0d0d',
              color: '#ffffff',
              fontFamily: 'Golos Text',
            }}
          >
            {background ? (
              <img
                src={background}
                width={WIDTH}
                height={HEIGHT}
                style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }}
                alt=""
              />
            ) : null}

            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background:
                  'linear-gradient(180deg, rgba(10,13,13,0.15) 0%, rgba(10,13,13,0.75) 55%, rgba(10,13,13,0.97) 100%)',
              }}
            />

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                justifyContent: 'flex-end',
                padding: '64px 72px',
                position: 'relative',
              }}
            >
              {page.section ? (
                <div
                  style={{
                    display: 'flex',
                    alignSelf: 'flex-start',
                    padding: '6px 18px',
                    borderRadius: 8,
                    border: `2px solid ${BRAND}`,
                    color: BRAND,
                    fontSize: 24,
                    marginBottom: 24,
                  }}
                >
                  {plain(page.section)}
                </div>
              ) : null}

              <div style={{ display: 'flex', fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>
                {plain(page.title)}
              </div>

              <div
                style={{
                  display: 'flex',
                  marginTop: 20,
                  fontSize: 30,
                  lineHeight: 1.35,
                  color: 'rgba(255,255,255,0.78)',
                  maxWidth: 940,
                }}
              >
                {plain(pageDescription(page, 130))}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginTop: 44,
                  fontSize: 26,
                  color: 'rgba(255,255,255,0.65)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    width: 56,
                    height: 4,
                    backgroundColor: BRAND,
                    marginRight: 20,
                  }}
                />
                <div style={{ display: 'flex', color: BRAND }}>{SITE_HOST}</div>
              </div>
            </div>
          </div>,
          {
            width: WIDTH,
            height: HEIGHT,
            fonts: loadedFonts,
          },
        );

        const png = Buffer.from(
          new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng(),
        );
        cards.set(key, { key, png });
        if (cards.size > CARD_CACHE_LIMIT) {
          const oldest = cards.keys().next().value;
          if (oldest !== undefined) cards.delete(oldest);
        }

        return new Response(new Uint8Array(png), { headers });
      },
    },
  },
});
