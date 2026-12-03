import { getDatabaseHandle } from '@/db/client';
import { PageCmsService } from './application/page-service';
import { SectionCmsService } from './application/section-service';
import { seedInitialPages } from './application/seed-pages';
import { SiteSettingsService } from './application/site-settings-service';
import { DrizzlePageRepository } from './infrastructure/drizzle-page-repo';
import { DrizzlePageSectionRepository } from './infrastructure/drizzle-section-repo';
import { DrizzleSiteSettingsRepository } from './infrastructure/drizzle-site-settings-repo';

export type {
  AccentTone,
  BlockContent,
  BlockContentMap,
  CtaBannerBlockContent,
  CtaButton,
  FeatureCardItem,
  FeatureCardsBlockContent,
  GalleryImageItem,
  HeroBlockContent,
  HeroStat,
  ImageGalleryBlockContent,
  NavPageDTO,
  Page,
  PageSection,
  PageSummaryDTO,
  PageWithSectionsDTO,
  RichTextBlockContent,
  SectionBlockType,
  TeamGridBlockContent,
  TeamMemberItem,
} from './domain/entities';
export { SECTION_BLOCK_TYPES } from './domain/entities';
export {
  DEFAULT_SITE_TYPOGRAPHY,
  FONT_IDS,
  FONT_OPTIONS,
  FONT_SIZE_OPTIONS,
  FONT_SIZE_TOKENS,
  TYPOGRAPHY_COLOR_SWATCHES,
  buildSectionTypographyCssVars,
  buildSiteTypographyCssVars,
  getFontCssStack,
  getSectionFontScale,
  getSiteFontScale,
  hasSectionTypographyOverrides,
  sectionTypographySchema,
  siteTypographySchema,
  type ColorSwatch,
  type FontId,
  type FontOption,
  type FontSizeOption,
  type FontSizeToken,
  type SectionTypography,
  type SiteTypographySettings,
} from './domain/typography';
export { RESERVED_SLUGS, normalizeAndValidateSlug, slugifyTitle } from './domain/slug';
export { assertSafeUrl, isSafeUrl, sanitizeRichHtml } from './domain/sanitizer';
export type {
  CreateSectionRecord,
  PageRepository,
  PageSectionRepository,
} from './domain/repositories';
export {
  createPageSchema,
  createSectionSchema,
  reorderSectionsSchema,
  sectionBlockTypeSchema,
  updatePageSchema,
  updateSectionSchema,
  validateAndSanitizeBlockContent,
} from './application/block-schemas';
export { PageCmsService } from './application/page-service';
export { SectionCmsService } from './application/section-service';
export { SiteSettingsService } from './application/site-settings-service';
export { seedInitialPages } from './application/seed-pages';
export { DrizzlePageRepository } from './infrastructure/drizzle-page-repo';
export { DrizzlePageSectionRepository } from './infrastructure/drizzle-section-repo';
export { DrizzleSiteSettingsRepository } from './infrastructure/drizzle-site-settings-repo';

export function createPageCmsServices() {
  const { db, sqlite } = getDatabaseHandle();
  const pageRepo = new DrizzlePageRepository(db);
  const sectionRepo = new DrizzlePageSectionRepository(db, sqlite);
  const siteSettingsRepo = new DrizzleSiteSettingsRepository(db);
  const pageService = new PageCmsService(pageRepo, sectionRepo);
  const sectionService = new SectionCmsService(pageService, sectionRepo);
  const siteSettingsService = new SiteSettingsService(siteSettingsRepo);

  return {
    pageRepo,
    sectionRepo,
    siteSettingsRepo,
    pageService,
    sectionService,
    siteSettingsService,
    seedInitialPages: () => seedInitialPages(pageRepo, pageService, sectionService),
  };
}
