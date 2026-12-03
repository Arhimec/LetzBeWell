import { eq } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { siteSettings } from '@/db/schema/page-cms';

export interface SiteSettingsRepository {
  getValueJson(key: string): Promise<string | null>;
  setValueJson(key: string, valueJson: string, updatedAt: string): Promise<void>;
  deleteKey(key: string): Promise<void>;
}

export class DrizzleSiteSettingsRepository implements SiteSettingsRepository {
  constructor(private readonly db: AppDatabase) {}

  async getValueJson(key: string): Promise<string | null> {
    const rows = await this.db
      .select({ valueJson: siteSettings.valueJson })
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);
    return rows[0]?.valueJson ?? null;
  }

  async setValueJson(key: string, valueJson: string, updatedAt: string): Promise<void> {
    await this.db
      .insert(siteSettings)
      .values({ key, valueJson, updatedAt })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { valueJson, updatedAt },
      });
  }

  async deleteKey(key: string): Promise<void> {
    await this.db.delete(siteSettings).where(eq(siteSettings.key, key));
  }
}
