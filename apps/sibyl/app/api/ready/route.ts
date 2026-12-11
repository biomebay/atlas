import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 2000;

/** Readiness: the database answers a trivial query. Used by monitoring, not liveness. */
export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      getPool().query('select 1'),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('database timeout')), TIMEOUT_MS);
      }),
    ]);

    return NextResponse.json({ ok: true, db: true });
  } catch (error) {
    console.warn(
      '[sibyl] readiness check failed:',
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json({ ok: false, db: false }, { status: 503 });
  } finally {
    if (timer) clearTimeout(timer);
  }
}
