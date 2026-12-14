import type { EditorSession, EditorUser, MediaAsset, MediaKind } from './entities';

export interface EditorUserRepository {
  findByEmail(email: string): Promise<EditorUser | null>;
  findById(id: string): Promise<EditorUser | null>;
  create(user: EditorUser): Promise<EditorUser>;
  upsertByEmail(user: EditorUser): Promise<{ user: EditorUser; created: boolean }>;
}

export interface EditorSessionRepository {
  create(session: EditorSession): Promise<EditorSession>;
  findValidByTokenHash(tokenHash: string, nowIso: string): Promise<EditorSession | null>;
  deleteByTokenHash(tokenHash: string): Promise<void>;
  deleteExpired(nowIso: string): Promise<number>;
}

export interface MediaAssetRepository {
  create(asset: MediaAsset): Promise<MediaAsset>;
  findById(id: string): Promise<MediaAsset | null>;
  listAll(kind?: MediaKind): Promise<MediaAsset[]>;
  deleteById(id: string): Promise<boolean>;
}

export interface BlobStore {
  write(storedFilename: string, data: Buffer): Promise<void>;
  read(storedFilename: string): Promise<Buffer>;
  remove(storedFilename: string): Promise<void>;
  exists(storedFilename: string): Promise<boolean>;
}

export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  verify(plainPassword: string, hash: string): Promise<boolean>;
  verifyDummy(plainPassword: string): Promise<void>;
}

export type RateLimitScope = 'login' | 'rsvp' | 'inquiry' | 'contact' | 'upload' | 'chat';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export interface RateLimiter {
  consume(scope: RateLimitScope, clientIp: string, nowMs?: number): RateLimitResult;
  reset(): void;
}
