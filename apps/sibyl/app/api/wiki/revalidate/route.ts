import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { CACHE_TAGS } from '@/lib/cache/tags';
import { resetSources } from '@/lib/content/source';
import { getServerEnv } from '@/lib/env/server';

export const dynamic = 'force-dynamic';

function sameToken(provided: string, expected: string) {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Sync scripts write to PostgreSQL outside Next, so they cannot invalidate the
 * data cache themselves. They call this endpoint with the shared bearer token
 * after a successful sync.
 */
export async function POST(request: Request) {
  const expected = getServerEnv().revalidateToken;
  const provided = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';

  if (!expected || !sameToken(provided, expected)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  revalidateTag(CACHE_TAGS.pages, { expire: 0 });
  revalidateTag(CACHE_TAGS.tree, { expire: 0 });
  revalidateTag(CACHE_TAGS.servers, { expire: 0 });
  resetSources();

  return NextResponse.json({ ok: true });
}
