import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { getEnvConfig } from '@/lib/env';
import { ValidationError } from '@/lib/errors';
import {
  buildSessionCookieHeader,
  createAuthService,
  enforceRateLimit,
  ensureInitialEditorFromEnv,
  extractClientIp,
  verifyCsrfOrigin,
} from '@/modules/auth-media';

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'login');
    await ensureInitialEditorFromEnv();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const authService = createAuthService();
    const result = await authService.login(body as { email: string; password: string }, {
      clientIp: extractClientIp(request),
    });

    const { cookieSecure } = getEnvConfig();
    const response = NextResponse.json({ editor: result.editor }, { status: 200 });
    response.headers.set(
      'Set-Cookie',
      buildSessionCookieHeader(result.rawSessionToken, result.maxAgeSeconds, cookieSecure)
    );
    return response;
  } catch (error) {
    return handleApiError(error, { path: '/api/auth/login', method: 'POST' });
  }
}
