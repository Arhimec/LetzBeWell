import crypto from 'node:crypto';
import { UnauthorizedError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { toEditorProfile, type EditorProfile } from '../domain/entities';
import type {
  EditorSessionRepository,
  EditorUserRepository,
  PasswordHasher,
} from '../domain/repositories';
import {
  generateSessionToken,
  hashSessionToken,
  normalizeEmail,
  toIsoNoMs,
} from '../domain/value-objects';
import { bootstrapEditorSchema, loginRequestSchema } from './schemas';

export interface LoginResult {
  editor: EditorProfile;
  rawSessionToken: string;
  expiresAt: string;
  maxAgeSeconds: number;
}

export interface AuthServiceOptions {
  sessionTtlDays: number;
}

export class AuthService {
  private readonly sessionTtlDays: number;

  constructor(
    private readonly users: EditorUserRepository,
    private readonly sessions: EditorSessionRepository,
    private readonly hasher: PasswordHasher,
    options: AuthServiceOptions = { sessionTtlDays: 7 }
  ) {
    this.sessionTtlDays = options.sessionTtlDays;
  }

  async login(
    rawInput: { email: string; password: string },
    context?: { clientIp?: string }
  ): Promise<LoginResult> {
    const parsed = loginRequestSchema.parse(rawInput);
    const email = normalizeEmail(parsed.email);

    const user = await this.users.findByEmail(email);
    if (!user) {
      // Equalize timing to prevent email enumeration
      await this.hasher.verifyDummy(parsed.password);
      logger.warn(
        { event: 'EditorLoginFailed', emailAttempted: email, clientIp: context?.clientIp },
        'Editor login failed'
      );
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await this.hasher.verify(parsed.password, user.passwordHash);
    if (!isValid) {
      logger.warn(
        { event: 'EditorLoginFailed', emailAttempted: email, clientIp: context?.clientIp },
        'Editor login failed'
      );
      throw new UnauthorizedError('Invalid email or password');
    }

    const now = new Date();
    const maxAgeSeconds = this.sessionTtlDays * 24 * 60 * 60;
    const expiresDate = new Date(now.getTime() + maxAgeSeconds * 1000);
    const { rawToken, tokenHash } = generateSessionToken();

    const sessionId = crypto.randomUUID();
    await this.sessions.create({
      id: sessionId,
      editorId: user.id,
      tokenHash,
      expiresAt: toIsoNoMs(expiresDate),
      createdAt: toIsoNoMs(now),
    });

    logger.info(
      { event: 'EditorLoggedIn', editorId: user.id, sessionId },
      'Editor authenticated successfully'
    );

    return {
      editor: toEditorProfile(user),
      rawSessionToken: rawToken,
      expiresAt: toIsoNoMs(expiresDate),
      maxAgeSeconds,
    };
  }

  async getSessionEditor(rawToken: string | null | undefined): Promise<EditorProfile | null> {
    if (!rawToken || rawToken.length < 32 || rawToken.length > 256) {
      return null;
    }

    const tokenHash = hashSessionToken(rawToken);
    const nowIso = toIsoNoMs(new Date());
    const session = await this.sessions.findValidByTokenHash(tokenHash, nowIso);
    if (!session) {
      return null;
    }

    const user = await this.users.findById(session.editorId);
    if (!user) {
      return null;
    }

    return toEditorProfile(user);
  }

  async logout(rawToken: string | null | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = hashSessionToken(rawToken);
    await this.sessions.deleteByTokenHash(tokenHash);
    logger.info({ event: 'EditorLoggedOut' }, 'Editor session invalidated');
  }

  async bootstrapEditor(rawInput: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<{ editor: EditorProfile; created: boolean }> {
    const parsed = bootstrapEditorSchema.parse(rawInput);
    const email = normalizeEmail(parsed.email);
    const passwordHash = await this.hasher.hash(parsed.password);

    const { user, created } = await this.users.upsertByEmail({
      id: crypto.randomUUID(),
      email,
      passwordHash,
      displayName: parsed.displayName,
      createdAt: toIsoNoMs(new Date()),
    });

    logger.info(
      { event: 'EditorBootstrapped', editorId: user.id, email: user.email, created },
      created ? 'Created initial Editor account' : 'Updated existing Editor account'
    );

    return {
      editor: toEditorProfile(user),
      created,
    };
  }

  async cleanupExpiredSessions(): Promise<number> {
    return this.sessions.deleteExpired(toIsoNoMs(new Date()));
  }
}
