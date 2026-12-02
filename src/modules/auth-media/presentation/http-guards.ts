import { getDatabaseHandle, getDb } from '@/db/client';
import { getEnvConfig } from '@/lib/env';
import { ForbiddenError, RateLimitError, UnauthorizedError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { AuthService } from '../application/auth-service';
import { MediaService } from '../application/media-service';
import type { EditorProfile } from '../domain/entities';
import type { BlobStore, RateLimiter, RateLimitScope } from '../domain/repositories';
import { SESSION_COOKIE_NAME } from '../domain/value-objects';
import { BcryptPasswordHasher } from '../infrastructure/bcrypt-hasher';
import {
  DrizzleEditorSessionRepository,
  DrizzleEditorUserRepository,
} from '../infrastructure/drizzle-auth-repo';
import { DrizzleMediaAssetRepository } from '../infrastructure/drizzle-media-repo';
import { GcsBlobStore } from '../infrastructure/gcs-blob-store';
import { LocalDiskBlobStore } from '../infrastructure/local-blob-store';
import { MemoryRateLimiter } from '../infrastructure/memory-rate-limiter';

const sharedRateLimiter = new MemoryRateLimiter();

export function getSharedRateLimiter(): RateLimiter {
  return sharedRateLimiter;
}

export function createAuthService(): AuthService {
  const db = getDb();
  const config = getEnvConfig();
  return new AuthService(
    new DrizzleEditorUserRepository(db),
    new DrizzleEditorSessionRepository(db),
    new BcryptPasswordHasher(),
    { sessionTtlDays: config.sessionTtlDays }
  );
}

export function createMediaService(): MediaService {
  const db = getDb();
  const config = getEnvConfig();
  const blobStore: BlobStore = config.gcsBucket
    ? new GcsBlobStore(config.gcsBucket, config.gcsMediaPrefix)
    : new LocalDiskBlobStore(config.uploadDir);

  return new MediaService(new DrizzleMediaAssetRepository(db), blobStore);
}

/**
 * Idempotently creates the first Editor user from INITIAL_EDITOR_EMAIL / INITIAL_EDITOR_PASSWORD
 * when the database has zero editors (ideal for first-boot serverless Cloud Run deployments).
 */
export async function ensureInitialEditorFromEnv(): Promise<boolean> {
  const email = process.env.INITIAL_EDITOR_EMAIL?.trim();
  const password = process.env.INITIAL_EDITOR_PASSWORD;
  if (!email || !password) {
    return false;
  }

  const { sqlite } = getDatabaseHandle();
  const row = sqlite.prepare('SELECT COUNT(*) AS count FROM editor_users').get() as
    | { count: number }
    | undefined;
  if ((row?.count ?? 0) > 0) {
    return false;
  }

  const displayName = process.env.INITIAL_EDITOR_NAME?.trim() || 'LetzBeWell Editor';
  await createAuthService().bootstrapEditor({ email, password, displayName });
  return true;
}

export function extractSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = trimmed.slice(0, eqIndex).trim();
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(trimmed.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

export function buildSessionCookieHeader(
  rawToken: string,
  maxAgeSeconds: number,
  secure: boolean
): string {
  const directives = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) {
    directives.push('Secure');
  }
  return directives.join('; ');
}

export function buildClearSessionCookieHeader(secure: boolean): string {
  const directives = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (secure) {
    directives.push('Secure');
  }
  return directives.join('; ');
}

export function extractClientIp(request: Request): string {
  const { trustProxy } = getEnvConfig();
  if (trustProxy) {
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor) {
      const firstIp = forwardedFor.split(',')[0]?.trim();
      if (firstIp) return firstIp;
    }
    const realIp = request.headers.get('x-real-ip')?.trim();
    if (realIp) return realIp;
  }
  return '127.0.0.1';
}

function getAllowedOrigins(request: Request): Set<string> {
  const origins = new Set<string>();
  const { appUrl } = getEnvConfig();

  try {
    origins.add(new URL(appUrl).origin);
  } catch {
    // Ignore malformed APP_URL fallback
  }

  try {
    origins.add(new URL(request.url).origin);
  } catch {
    // Ignore malformed request URL
  }

  const host = request.headers.get('host');
  if (host) {
    const proto = request.headers.get('x-forwarded-proto') ?? 'http';
    origins.add(`${proto}://${host}`);
    origins.add(`https://${host}`);
    origins.add(`http://${host}`);
  }

  return origins;
}

/**
 * Verifies same-origin Origin (or fallback Referer) on state-changing HTTP requests.
 */
export function verifyCsrfOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return;
  }

  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');

  // Allow non-browser / direct curl API tests without Origin or Referer only when neither is sent;
  // browsers always send Origin on cross-origin POST/PUT/PATCH/DELETE.
  if (!originHeader && !refererHeader) {
    return;
  }

  const allowedOrigins = getAllowedOrigins(request);
  let candidateOrigin: string | null = null;

  if (originHeader) {
    if (originHeader === 'null') {
      logger.warn({ method, originHeader }, 'CSRF check rejected null Origin');
      throw new ForbiddenError('Cross-origin request rejected');
    }
    try {
      candidateOrigin = new URL(originHeader).origin;
    } catch {
      throw new ForbiddenError('Invalid Origin header');
    }
  } else if (refererHeader) {
    try {
      candidateOrigin = new URL(refererHeader).origin;
    } catch {
      throw new ForbiddenError('Invalid Referer header');
    }
  }

  if (!candidateOrigin || !allowedOrigins.has(candidateOrigin)) {
    logger.warn(
      { method, candidateOrigin, allowed: Array.from(allowedOrigins) },
      'CSRF origin mismatch rejected'
    );
    throw new ForbiddenError('Cross-origin request rejected');
  }
}

export function enforceRateLimit(
  request: Request,
  scope: RateLimitScope,
  limiter: RateLimiter = sharedRateLimiter
): void {
  const clientIp = extractClientIp(request);
  const result = limiter.consume(scope, clientIp);
  if (!result.allowed) {
    logger.warn(
      { event: 'RateLimitExceeded', scope, clientIp, retryAfterSeconds: result.retryAfterSeconds },
      'Rate limit exceeded'
    );
    throw new RateLimitError(result.retryAfterSeconds);
  }
}

export async function requireEditor(
  request: Request,
  authService: AuthService = createAuthService()
): Promise<EditorProfile> {
  const rawToken = extractSessionToken(request);
  const editor = await authService.getSessionEditor(rawToken);
  if (!editor) {
    throw new UnauthorizedError('Editor authentication required');
  }
  return editor;
}
