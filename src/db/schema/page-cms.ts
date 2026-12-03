import { sqliteTable, text, integer, uniqueIndex, index } from 'drizzle-orm/sqlite-core';

export const pages = sqliteTable(
  'pages',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    isSystemPage: integer('is_system_page', { mode: 'boolean' }).notNull().default(false),
    showInNav: integer('show_in_nav', { mode: 'boolean' }).notNull().default(true),
    navOrder: integer('nav_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('idx_pages_slug').on(table.slug),
    index('idx_pages_nav').on(table.showInNav, table.navOrder),
  ]
);

export const pageSections = sqliteTable(
  'page_sections',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    blockType: text('block_type').notNull(),
    sortOrder: integer('sort_order').notNull(),
    contentJson: text('content_json').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_page_sections_page_order').on(table.pageId, table.sortOrder)]
);

export const siteSettings = sqliteTable('site_settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAt: text('updated_at').notNull(),
});
