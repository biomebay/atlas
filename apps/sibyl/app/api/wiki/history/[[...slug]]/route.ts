import { NextResponse } from 'next/server';
import { getAccess } from '@/lib/auth';
import { DEFAULT_SERVER } from '@/lib/content/default-server';
import { getPage, getRevision, listRevisions } from '@/lib/content/pages';

export const dynamic = 'force-dynamic';

/** History is editor-only: it exposes authors and previous drafts. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const access = await getAccess();
  if (!access?.canEdit) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const { slug } = await params;
  const key = (slug ?? []).join('/');
  const url = new URL(request.url);
  const requested = url.searchParams.get('server') ?? DEFAULT_SERVER;
  const server = /^[a-z0-9-]+$/.test(requested) ? requested : DEFAULT_SERVER;

  const page = await getPage(server, key);
  if (!page) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const revisionId = Number(url.searchParams.get('revision'));
  if (Number.isInteger(revisionId) && revisionId > 0) {
    const revision = await getRevision(server, key, revisionId);
    if (!revision) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }
    return NextResponse.json({ revision });
  }

  return NextResponse.json({ revisions: await listRevisions(server, key) });
}
