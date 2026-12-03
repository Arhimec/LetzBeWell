import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import { getEnvConfig } from '@/lib/env';

export type AppDatabase = BetterSQLite3Database<typeof schema>;

export interface DatabaseHandle {
  db: AppDatabase;
  sqlite: Database.Database;
  close: () => void;
}

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS editor_users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_editor_users_email ON editor_users(email);

CREATE TABLE IF NOT EXISTS editor_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  editor_id TEXT NOT NULL REFERENCES editor_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_editor_sessions_token_hash ON editor_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_editor_sessions_expires_at ON editor_sessions(expires_at);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('image', 'document')),
  original_filename TEXT NOT NULL,
  stored_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  uploaded_by TEXT REFERENCES editor_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_media_assets_stored_filename ON media_assets(stored_filename);
CREATE INDEX IF NOT EXISTS idx_media_assets_kind ON media_assets(kind);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_system_page INTEGER NOT NULL DEFAULT 0,
  show_in_nav INTEGER NOT NULL DEFAULT 1,
  nav_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pages_slug ON pages(slug);
CREATE INDEX IF NOT EXISTS idx_pages_nav ON pages(show_in_nav, nav_order);

CREATE TABLE IF NOT EXISTS page_sections (
  id TEXT PRIMARY KEY NOT NULL,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  block_type TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  content_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_page_sections_page_order ON page_sections(page_id, sort_order);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('Kids', 'Adults', 'Workplace', 'Community')),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  location TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'EN',
  price_label TEXT NOT NULL DEFAULT 'Free',
  description TEXT NOT NULL DEFAULT '',
  max_capacity INTEGER NOT NULL CHECK(max_capacity >= 1),
  seats_reserved INTEGER NOT NULL DEFAULT 0 CHECK(seats_reserved >= 0 AND seats_reserved <= max_capacity),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);

CREATE TABLE IF NOT EXISTS event_registrations (
  id TEXT PRIMARY KEY NOT NULL,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  seats_count INTEGER NOT NULL CHECK(seats_count >= 1 AND seats_count <= 10),
  email_status TEXT NOT NULL DEFAULT 'pending' CHECK(email_status IN ('pending', 'sent', 'logged', 'failed')),
  email_error TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_event_registrations_event ON event_registrations(event_id, created_at);

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  beneficiary_group TEXT NOT NULL CHECK(beneficiary_group IN ('kids', 'adults', 'workplaces', 'community')),
  summary TEXT NOT NULL,
  details TEXT NOT NULL,
  target_audience TEXT NOT NULL,
  outcome TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_programs_group_order ON programs(beneficiary_group, sort_order);

CREATE TABLE IF NOT EXISTS program_inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  requester_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  organization TEXT NOT NULL DEFAULT '',
  group_size TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  selected_programs_json TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending' CHECK(email_status IN ('pending', 'sent', 'logged', 'failed')),
  email_error TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_program_inquiries_created ON program_inquiries(created_at);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY NOT NULL,
  sender_name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending' CHECK(email_status IN ('pending', 'sent', 'logged', 'failed')),
  email_error TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages(created_at);

CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('article', 'file', 'link', 'picture')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  tag TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  article_html TEXT,
  external_url TEXT,
  media_asset_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(type, published_at);
CREATE INDEX IF NOT EXISTS idx_resources_media ON resources(media_asset_id);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('present', 'past', 'future')),
  beneficiary TEXT NOT NULL,
  location TEXT NOT NULL,
  date_label TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  impact TEXT NOT NULL DEFAULT '',
  preset_theme TEXT NOT NULL DEFAULT 'amber' CHECK(preset_theme IN ('amber', 'mint', 'coral')),
  cover_media_id TEXT REFERENCES media_assets(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status, created_at);

CREATE TABLE IF NOT EXISTS project_photos (
  id TEXT PRIMARY KEY NOT NULL,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  media_asset_id TEXT NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_project_photos_project ON project_photos(project_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_project_photos_media ON project_photos(media_asset_id);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export function createDatabase(databasePath: string): DatabaseHandle {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const sqlite = new Database(databasePath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');
  sqlite.exec(INIT_SQL);

  const db = drizzle(sqlite, { schema });
  return {
    db,
    sqlite,
    close: () => sqlite.close(),
  };
}

let cachedHandle: DatabaseHandle | null = null;
let cachedPath: string | null = null;

export function getDatabaseHandle(): DatabaseHandle {
  const { databasePath } = getEnvConfig();
  if (cachedHandle && cachedPath === databasePath) {
    return cachedHandle;
  }
  if (cachedHandle) {
    cachedHandle.close();
  }
  cachedHandle = createDatabase(databasePath);
  cachedPath = databasePath;
  return cachedHandle;
}

export function getDb(): AppDatabase {
  return getDatabaseHandle().db;
}

export function resetCachedDatabase(): void {
  if (cachedHandle) {
    cachedHandle.close();
    cachedHandle = null;
    cachedPath = null;
  }
}
