import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Liveness only: the process is up and can serve requests. Database readiness
 * lives in `/api/ready`, so a database blip does not restart a healthy container.
 */
export function GET() {
  return NextResponse.json({ ok: true, uptime: Math.round(process.uptime()) });
}
