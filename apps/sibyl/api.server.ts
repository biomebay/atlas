import { randomUUID, timingSafeEqual } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { getAccess } from '@/lib/auth';
import { invalidateTags } from '@/lib/cache/store';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { DEFAULT_SERVER, pageUrl, resolveRoute, serverDisplayName } from '@/lib/content/default-server';
import { getPage, getRevision, listRevisions, savePage } from '@/lib/content/pages';
import { resetSources } from '@/lib/content/source';
import { getServers } from '@/lib/content/servers';
import { database, getPool } from '@/lib/db';
import {
  wikiImages,
  wikiPageTranslations,
  wikiPages,
  wikiSectionTranslations,
} from '@/lib/db/schema';
import { getServerEnv } from '@/lib/env/server';
import { getLocale } from '@/lib/i18n/locale';
import { isSameOrigin } from '@/lib/utils/request';

const json = (data: unknown, init?: ResponseInit) => Response.json(data, init);
const notFound = () => new Response('Not Found', { status: 404 });

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_SIZE = 8 * 1024 * 1024;
const MAX_BODY = MAX_SIZE + 128 * 1024;
const LIMIT = 20;

async function currentServer(request: Request) {
  const referer = request.headers.get('referer');
  if (!referer) return resolveRoute([], []);

  try {
    const segments = new URL(referer).pathname.split('/').filter(Boolean).map(decodeURIComponent);
    return resolveRoute(segments, await getServers());
  } catch {
    return resolveRoute([], []);
  }
}

async function handleSearch(request: Request) {
  const query = (new URL(request.url).searchParams.get('query') || '').trim();
  if (!query) return json([]);

  const { server } = await currentServer(request);
  const locale = await getLocale();
  const servers = await getServers();
  const serverInfo = servers.find((item) => item.id === server);
  const serverName = serverInfo ? serverDisplayName(serverInfo, locale) : server;
  const db = await database();

  type Row = {
    slug: string;
    title: string;
    section?: string | null;
    section_title?: string | null;
    excerpt?: string | null;
  };
  const headlineOptions = 'StartSel=[H], StopSel=[/H], MaxWords=28, MinWords=8, MaxFragments=1';
  const serverImage = serverInfo?.image ?? null;
  const result =
    locale === 'en'
      ? await db.execute<Row>(sql`
          select t.slug, t.title, p.section, st.title as section_title,
            ts_headline(
              'english',
              regexp_replace(
                regexp_replace(t.html, '<h[1-6][^>]*>[^<]*</h[1-6]>', ' ', 'gi'),
                '<[^>]+>',
                ' ',
                'g'
              ),
              websearch_to_tsquery('english', ${query}),
              ${headlineOptions}
            ) as excerpt
          from ${wikiPageTranslations} t
          join ${wikiPages} p on p.server = t.server and p.slug = t.slug
          left join ${wikiSectionTranslations} st
            on st.server = p.server and st.section = p.section and st.locale = 'en'
          where t.server = ${server}
            and t.locale = 'en'
            and t.source_hash = p.content_hash
            and t.search_vector @@ websearch_to_tsquery('english', ${query})
          order by ts_rank(t.search_vector, websearch_to_tsquery('english', ${query})) desc, t.title
          limit ${LIMIT}
        `)
      : await db.execute<Row>(sql`
          select slug, title, section,
            ts_headline(
              'russian',
              regexp_replace(
                regexp_replace(html, '<h[1-6][^>]*>[^<]*</h[1-6]>', ' ', 'gi'),
                '<[^>]+>',
                ' ',
                'g'
              ),
              websearch_to_tsquery('russian', ${query}),
              ${headlineOptions}
            ) as excerpt
          from ${wikiPages}
          where server = ${server}
            and search_vector @@ websearch_to_tsquery('russian', ${query})
          order by ts_rank(search_vector, websearch_to_tsquery('russian', ${query})) desc, title
          limit ${LIMIT}
        `);

  return json(
    result.rows.map((row) => {
      const url = pageUrl(server, row.slug);
      return {
        id: url,
        url,
        type: 'page' as const,
        content: row.title,
        excerpt: row.excerpt?.replace(/\s+/g, ' ').trim() || null,
        section: row.section_title?.trim() || row.section || null,
        serverName,
        serverImage,
      };
    }),
  );
}

async function handleReady() {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      getPool().query('select 1'),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('database timeout')), 2000);
      }),
    ]);
    return json({ ok: true, db: true });
  } catch (error) {
    console.warn(
      '[sibyl] readiness check failed:',
      error instanceof Error ? error.message : error,
    );
    return json({ ok: false, db: false }, { status: 503 });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function handleImage(id: string) {
  const db = await database();
  const [row] = await db
    .select({ mime: wikiImages.mime, data: wikiImages.data })
    .from(wikiImages)
    .where(eq(wikiImages.id, id))
    .limit(1);

  if (!row) return notFound();

  const bytes = new Uint8Array(row.data);
  return new Response(bytes.buffer as ArrayBuffer, {
    headers: {
      'Content-Type': row.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

async function handleHistory(request: Request, slug: string[]) {
  const access = await getAccess();
  if (!access?.canEdit) return json({ error: 'forbidden' }, { status: 403 });

  const key = slug.join('/');
  const url = new URL(request.url);
  const requested = url.searchParams.get('server') ?? DEFAULT_SERVER;
  const server = /^[a-z0-9-]+$/.test(requested) ? requested : DEFAULT_SERVER;

  const page = await getPage(server, key);
  if (!page) return notFound();

  const revisionId = Number(url.searchParams.get('revision'));
  if (Number.isInteger(revisionId) && revisionId > 0) {
    const revision = await getRevision(server, key, revisionId);
    if (!revision) return notFound();
    return json({ revision });
  }

  return json({ revisions: await listRevisions(server, key) });
}

async function handleSavePage(request: Request, slug: string[]) {
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, { status: 403 });

  const access = await getAccess();
  if (!access?.canEdit) return json({ error: 'forbidden' }, { status: 403 });

  const key = slug.join('/');
  const requested = new URL(request.url).searchParams.get('server') ?? DEFAULT_SERVER;
  const server = /^[a-z0-9-]+$/.test(requested) ? requested : DEFAULT_SERVER;

  const page = await getPage(server, key);
  if (!page) return json({ error: 'not found' }, { status: 404 });

  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    description?: unknown;
    html?: unknown;
    version?: unknown;
  } | null;

  if (!body || typeof body.html !== 'string') {
    return json({ error: 'bad request' }, { status: 400 });
  }

  const version =
    typeof body.version === 'number' && Number.isInteger(body.version) && body.version > 0
      ? body.version
      : undefined;

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : page.description;

  if (!title || title.length > 200) {
    return json({ error: 'invalid title' }, { status: 400 });
  }

  const saved = await savePage(
    server,
    key,
    { title, description: description.slice(0, 500), html: body.html },
    access.nickname,
    version,
  );

  if (!saved.ok) {
    return saved.reason === 'conflict'
      ? json({ error: 'conflict' }, { status: 409 })
      : json({ error: 'not found' }, { status: 404 });
  }

  invalidateTags([CACHE_TAGS.pages, CACHE_TAGS.tree]);
  resetSources();

  return json({
    ok: true,
    updatedAt: saved.page.updatedAt.toISOString(),
    version: saved.page.version,
  });
}

function sameToken(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handleRevalidate(request: Request) {
  const expected = getServerEnv().revalidateToken;
  const provided = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!expected || !sameToken(provided, expected)) {
    return json({ error: 'forbidden' }, { status: 403 });
  }

  invalidateTags([CACHE_TAGS.pages, CACHE_TAGS.tree, CACHE_TAGS.servers]);
  resetSources();
  return json({ ok: true });
}

type LimitedBody = { ok: true; body: Uint8Array } | { ok: false; error: 'no-body' | 'too-large' };

async function readLimited(request: Request, limit: number): Promise<LimitedBody> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) return { ok: false, error: 'too-large' };

  const reader = request.body?.getReader();
  if (!reader) return { ok: false, error: 'no-body' };

  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return { ok: false, error: 'too-large' };
    }
    chunks.push(value);
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, body };
}

async function handleUpload(request: Request) {
  const access = await getAccess();
  if (!access?.canEdit) return json({ error: 'forbidden' }, { status: 403 });
  if (!isSameOrigin(request)) return json({ error: 'forbidden' }, { status: 403 });

  const limited = await readLimited(request, MAX_BODY);
  if (!limited.ok) {
    return json(
      { error: limited.error },
      { status: limited.error === 'too-large' ? 413 : 400 },
    );
  }

  const contentType = request.headers.get('content-type');
  const form = await new Response(limited.body.buffer as ArrayBuffer, {
    headers: contentType ? { 'content-type': contentType } : undefined,
  })
    .formData()
    .catch(() => null);

  const file = form?.get('file');
  if (!(file instanceof File)) return json({ error: 'bad request' }, { status: 400 });

  const ext = EXTENSIONS[file.type];
  if (!ext) return json({ error: 'unsupported type' }, { status: 415 });
  if (file.size > MAX_SIZE) return json({ error: 'too large' }, { status: 413 });

  const id = `${randomUUID()}.${ext}`;
  const data = Buffer.from(await file.arrayBuffer());
  const db = await database();
  await db.insert(wikiImages).values({ id, mime: file.type, data });

  return json({ url: `/api/images/${id}` });
}

export async function handleApi(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const segments = url.pathname.split('/').filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  if (segments[0] !== 'api') return notFound();
  const rest = segments.slice(1);
  const method = request.method.toUpperCase();

  if (method === 'GET' && rest.length === 1 && rest[0] === 'health') {
    return json({ ok: true, uptime: Math.round(process.uptime()) });
  }
  if (method === 'GET' && rest.length === 1 && rest[0] === 'ready') {
    return handleReady();
  }
  if (method === 'GET' && rest.length === 1 && rest[0] === 'search') {
    return handleSearch(request);
  }
  if (method === 'GET' && rest.length === 2 && rest[0] === 'images') {
    return handleImage(rest[1]);
  }
  if (rest[0] === 'wiki') {
    if (method === 'GET' && rest[1] === 'history') {
      return handleHistory(request, rest.slice(2));
    }
    if (method === 'PUT' && rest[1] === 'pages') {
      return handleSavePage(request, rest.slice(2));
    }
    if (method === 'POST' && rest[1] === 'revalidate' && rest.length === 2) {
      return handleRevalidate(request);
    }
    if (method === 'POST' && rest[1] === 'upload' && rest.length === 2) {
      return handleUpload(request);
    }
  }

  return notFound();
}
