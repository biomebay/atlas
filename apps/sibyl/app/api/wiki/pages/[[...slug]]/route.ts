import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { getAccess } from '@/lib/auth';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { getPage, savePage } from '@/lib/content/pages';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { resetSources } from '@/lib/content/source';
import { isSameOrigin } from '@/lib/utils/request';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, { params }: { params: Promise<{ slug?: string[] }> }) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const access = await getAccess();
  if (!access?.canEdit) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { slug } = await params;
  const key = (slug ?? []).join('/');
  const requested = new URL(request.url).searchParams.get('server') ?? DEFAULT_SERVER;
  const server = /^[a-z0-9-]+$/.test(requested) ? requested : DEFAULT_SERVER;

  const page = await getPage(server, key);
  if (!page) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: unknown;
    description?: unknown;
    html?: unknown;
    version?: unknown;
  } | null;

  if (!body || typeof body.html !== 'string') {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  const version =
    typeof body.version === 'number' && Number.isInteger(body.version) && body.version > 0
      ? body.version
      : undefined;

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : page.description;

  if (!title || title.length > 200) {
    return NextResponse.json({ error: 'invalid title' }, { status: 400 });
  }

  const saved = await savePage(
    server,
    key,
    {
      title,
      description: description.slice(0, 500),
      html: body.html,
    },
    access.nickname,
    version,
  );

  if (!saved.ok) {
    return saved.reason === 'conflict'
      ? NextResponse.json({ error: 'conflict' }, { status: 409 })
      : NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  // the page, its metadata and the sidebar title may all have changed
  revalidateTag(CACHE_TAGS.pages, { expire: 0 });
  revalidateTag(CACHE_TAGS.tree, { expire: 0 });
  resetSources();

  return NextResponse.json({
    ok: true,
    updatedAt: saved.page.updatedAt.toISOString(),
    version: saved.page.version,
  });
}
