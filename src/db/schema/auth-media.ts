import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

export const editorUsers = sqliteTable(
  'editor_users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    displayName: text('display_name').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [uniqueIndex('idx_editor_users_email').on(table.email)]
);

export const editorSessions = sqliteTable(
  'editor_sessions',
  {
    id: text('id').primaryKey(),
    editorId: text('editor_id')
      .notNull()
      .references(() => editorUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('idx_editor_sessions_token_hash').on(table.tokenHash),
    index('idx_editor_sessions_expires_at').on(table.expiresAt),
  ]
);

export const mediaAssets = sqliteTable(
  'media_assets',
  {
    id: text('id').primaryKey(),
    kind: text('kind', { enum: ['image', 'document'] }).notNull(),
    originalFilename: text('original_filename').notNull(),
    storedFilename: text('stored_filename').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    altText: text('alt_text').notNull().default(''),
    uploadedBy: text('uploaded_by').references(() => editorUsers.id, { onDelete: 'set null' }),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('idx_media_assets_stored_filename').on(table.storedFilename),
    index('idx_media_assets_kind').on(table.kind),
  ]
);
