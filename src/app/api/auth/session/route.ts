import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { createAuthService, extractSessionToken } from '@/modules/auth-media';

export async function GET(request: Request) {
  try {
    const rawToken = extractSessionToken(request);
    const authService = createAuthService();
    const editor = await authService.getSessionEditor(rawToken);

    if (!editor) {
      return NextResponse.json(
        { authenticated: false, editor: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { authenticated: true, editor },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return handleApiError(error, { path: '/api/auth/session', method: 'GET' });
  }
}
