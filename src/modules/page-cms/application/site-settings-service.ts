import { logger } from '@/lib/logger';
import { toIsoNoMs } from '@/modules/auth-media';
import {
  DEFAULT_SITE_TYPOGRAPHY,
  siteTypographySchema,
  type SiteTypographySettings,
} from '../domain/typography';
import type { SiteSettingsRepository } from '../infrastructure/drizzle-site-settings-repo';

const TYPOGRAPHY_SETTINGS_KEY = 'typography';

export class SiteSettingsService {
  constructor(private readonly repo: SiteSettingsRepository) {}

  async getTypographySettings(): Promise<SiteTypographySettings> {
    const raw = await this.repo.getValueJson(TYPOGRAPHY_SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_SITE_TYPOGRAPHY };
    }
    try {
      const parsedJson = JSON.parse(raw) as unknown;
      return siteTypographySchema.parse(parsedJson);
    } catch {
      return { ...DEFAULT_SITE_TYPOGRAPHY };
    }
  }

  async updateTypographySettings(
    rawInput: unknown,
    context: { editorId: string }
  ): Promise<SiteTypographySettings> {
    const validated = siteTypographySchema.parse(rawInput);
    const now = toIsoNoMs(new Date());
    await this.repo.setValueJson(TYPOGRAPHY_SETTINGS_KEY, JSON.stringify(validated), now);
    logger.info(
      {
        event: 'SiteTypographyUpdated',
        editorId: context.editorId,
        headingFont: validated.headingFont,
        bodyFont: validated.bodyFont,
        baseSize: validated.baseSize,
      },
      'Site typography settings updated'
    );
    return validated;
  }

  async resetTypographySettings(context: { editorId: string }): Promise<SiteTypographySettings> {
    await this.repo.deleteKey(TYPOGRAPHY_SETTINGS_KEY);
    logger.info(
      { event: 'SiteTypographyReset', editorId: context.editorId },
      'Site typography settings reset to defaults'
    );
    return { ...DEFAULT_SITE_TYPOGRAPHY };
  }
}
