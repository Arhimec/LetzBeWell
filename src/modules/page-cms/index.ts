import { getDatabaseHandle } from '@/db/client';
import { PageCmsService } from './application/page-service';
import { SectionCmsService } from './application/section-service';
import { seedInitialPages } from './application/seed-pages';
import { DrizzlePageRepository } from './infrastructure/drizzle-page-repo';
import { DrizzlePageSectionRepository } from './infrastructure/drizzle-section-repo';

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
export { seedInitialPages } from './application/seed-pages';
export { DrizzlePageRepository } from './infrastructure/drizzle-page-repo';
export { DrizzlePageSectionRepository } from './infrastructure/drizzle-section-repo';

export function createPageCmsServices() {
  const { db, sqlite } = getDatabaseHandle();
  const pageRepo = new DrizzlePageRepository(db);
  const sectionRepo = new DrizzlePageSectionRepository(db, sqlite);
  const pageService = new PageCmsService(pageRepo, sectionRepo);
  const sectionService = new SectionCmsService(pageService, sectionRepo);

  return {
    pageRepo,
    sectionRepo,
    pageService,
    sectionService,
    seedInitialPages: () => seedInitialPages(pageRepo, pageService, sectionService),
  };
}
