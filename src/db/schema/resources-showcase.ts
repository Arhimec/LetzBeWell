import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { mediaAssets } from './auth-media';

export const resources = sqliteTable(
  'resources',
  {
    id: text('id').primaryKey(),
    type: text('type', { enum: ['article', 'file', 'link', 'picture'] }).notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    tag: text('tag').notNull(),
    badge: text('badge').notNull().default(''),
    author: text('author').notNull().default(''),
    publishedAt: text('published_at').notNull(),
    articleHtml: text('article_html'),
    externalUrl: text('external_url'),
    mediaAssetId: text('media_asset_id').references(() => mediaAssets.id, {
      onDelete: 'set null',
    }),
    altText: text('alt_text').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('idx_resources_type').on(table.type, table.publishedAt),
    index('idx_resources_media').on(table.mediaAssetId),
  ]
);

export const projects = sqliteTable(
  'projects',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    status: text('status', { enum: ['present', 'past', 'future'] }).notNull(),
    beneficiary: text('beneficiary').notNull(),
    location: text('location').notNull(),
    dateLabel: text('date_label').notNull().default(''),
    summary: text('summary').notNull(),
    impact: text('impact').notNull().default(''),
    presetTheme: text('preset_theme', { enum: ['amber', 'mint', 'coral'] })
      .notNull()
      .default('amber'),
    coverMediaId: text('cover_media_id').references(() => mediaAssets.id, {
      onDelete: 'set null',
    }),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_projects_status').on(table.status, table.createdAt)]
);

export const projectPhotos = sqliteTable(
  'project_photos',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    mediaAssetId: text('media_asset_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'cascade' }),
    caption: text('caption').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_project_photos_project').on(table.projectId, table.sortOrder),
    index('idx_project_photos_media').on(table.mediaAssetId),
  ]
);
