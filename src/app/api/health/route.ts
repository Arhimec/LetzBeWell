import { NextResponse } from 'next/server';
import { getDatabaseHandle } from '@/db/client';
import { getEnvConfig } from '@/lib/env';
import { ensureInitialEditorFromEnv } from '@/modules/auth-media';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { sqlite } = getDatabaseHandle();
    sqlite.prepare('SELECT 1 AS ok').get();
    await ensureInitialEditorFromEnv();

    const config = getEnvConfig();
    return NextResponse.json(
      {
        status: 'ok',
        storage: config.gcsBucket ? 'gcs' : 'local',
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        message: error instanceof Error ? error.message : 'Database readiness check failed',
      },
      { status: 503 }
    );
  }
}
