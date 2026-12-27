import { NextResponse } from 'next/server';
import { pingDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { mode, componentCount } = await pingDatabase();
    return NextResponse.json({
      status: 'ok',
      mode,
      componentCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database heartbeat failed';
    return NextResponse.json({ status: 'error', error: message }, { status: 500 });
  }
}
