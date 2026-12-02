export type {
  EditorProfile,
  EditorSession,
  EditorUser,
  MediaAsset,
  MediaAssetDTO,
  MediaKind,
} from './domain/entities';
export { toEditorProfile, toMediaAssetDTO } from './domain/entities';
export {
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  MIN_PASSWORD_LENGTH,
  SESSION_COOKIE_NAME,
  generateSessionToken,
  hashSessionToken,
  isValidUuid,
  normalizeEmail,
  sanitizeFilename,
  toIsoNoMs,
} from './domain/value-objects';
export { inspectMediaBuffer, type InspectedMedia } from './domain/magic-bytes';
export type {
  BlobStore,
  EditorSessionRepository,
  EditorUserRepository,
  MediaAssetRepository,
  PasswordHasher,
  RateLimitResult,
  RateLimitScope,
  RateLimiter,
} from './domain/repositories';
export { AuthService, type LoginResult } from './application/auth-service';
export { MediaService, type ServedMedia, type UploadMediaInput } from './application/media-service';
export {
  bootstrapEditorSchema,
  loginRequestSchema,
  mediaAltTextSchema,
  mediaKindQuerySchema,
} from './application/schemas';
export { BcryptPasswordHasher, DEFAULT_BCRYPT_ROUNDS } from './infrastructure/bcrypt-hasher';
export {
  DrizzleEditorSessionRepository,
  DrizzleEditorUserRepository,
} from './infrastructure/drizzle-auth-repo';
export { DrizzleMediaAssetRepository } from './infrastructure/drizzle-media-repo';
export {
  GcsBlobStore,
  type GcsBucketLike,
  type GcsFileLike,
} from './infrastructure/gcs-blob-store';
export { LocalDiskBlobStore } from './infrastructure/local-blob-store';
export {
  DEFAULT_RATE_LIMIT_RULES,
  MemoryRateLimiter,
  type RateLimitRule,
} from './infrastructure/memory-rate-limiter';
export {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createAuthService,
  createMediaService,
  enforceRateLimit,
  ensureInitialEditorFromEnv,
  extractClientIp,
  extractSessionToken,
  getSharedRateLimiter,
  requireEditor,
  verifyCsrfOrigin,
} from './presentation/http-guards';
