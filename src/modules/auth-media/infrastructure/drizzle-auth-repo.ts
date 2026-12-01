import { and, eq, gt, lt } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { editorSessions, editorUsers } from '@/db/schema';
import type { EditorSession, EditorUser } from '../domain/entities';
import type { EditorSessionRepository, EditorUserRepository } from '../domain/repositories';

export class DrizzleEditorUserRepository implements EditorUserRepository {
  constructor(private readonly db: AppDatabase) {}

  async findByEmail(email: string): Promise<EditorUser | null> {
    const row = this.db
      .select()
      .from(editorUsers)
      .where(eq(editorUsers.email, email))
      .get();
    return row ?? null;
  }

  async findById(id: string): Promise<EditorUser | null> {
    const row = this.db.select().from(editorUsers).where(eq(editorUsers.id, id)).get();
    return row ?? null;
  }

  async create(user: EditorUser): Promise<EditorUser> {
    this.db.insert(editorUsers).values(user).run();
    return user;
  }

  async upsertByEmail(user: EditorUser): Promise<{ user: EditorUser; created: boolean }> {
    const existing = await this.findByEmail(user.email);
    if (existing) {
      this.db
        .update(editorUsers)
        .set({
          passwordHash: user.passwordHash,
          displayName: user.displayName,
        })
        .where(eq(editorUsers.id, existing.id))
        .run();
      return {
        user: {
          ...existing,
          passwordHash: user.passwordHash,
          displayName: user.displayName,
        },
        created: false,
      };
    }

    await this.create(user);
    return { user, created: true };
  }
}

export class DrizzleEditorSessionRepository implements EditorSessionRepository {
  constructor(private readonly db: AppDatabase) {}

  async create(session: EditorSession): Promise<EditorSession> {
    this.db.insert(editorSessions).values(session).run();
    return session;
  }

  async findValidByTokenHash(tokenHash: string, nowIso: string): Promise<EditorSession | null> {
    const row = this.db
      .select()
      .from(editorSessions)
      .where(and(eq(editorSessions.tokenHash, tokenHash), gt(editorSessions.expiresAt, nowIso)))
      .get();
    return row ?? null;
  }

  async deleteByTokenHash(tokenHash: string): Promise<void> {
    this.db.delete(editorSessions).where(eq(editorSessions.tokenHash, tokenHash)).run();
  }

  async deleteExpired(nowIso: string): Promise<number> {
    const result = this.db
      .delete(editorSessions)
      .where(lt(editorSessions.expiresAt, nowIso))
      .run();
    return result.changes;
  }
}
