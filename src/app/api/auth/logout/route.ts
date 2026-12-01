import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { getEnvConfig } from '@/lib/env';
import {
  buildClearSessionCookieHeader,
  createAuthService,
  extractSessionToken,
  verifyCsrfOrigin,
} from '@/modules/auth-media';

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);

    const rawToken = extractSessionToken(request);
    if (rawToken) {
      const authService = createAuthService();
      await authService.logout(rawToken);
    }

    const { cookieSecure } = getEnvConfig();
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Set-Cookie': buildClearSessionCookieHeader(cookieSecure),
      },
    });
  } catch (error) {
    return handleApiError(error, { path: '/api/auth/logout', method: 'POST' });
  }
}
