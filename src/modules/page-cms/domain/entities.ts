import type { SectionTypography } from './typography';

export const SECTION_BLOCK_TYPES = [
  'hero',
  'rich_text',
  'feature_cards',
  'image_gallery',
  'cta_banner',
  'team_grid',
] as const;

export type SectionBlockType = (typeof SECTION_BLOCK_TYPES)[number];

export type AccentTone = 'amber' | 'mint' | 'coral' | 'neutral';

export interface CtaButton {
  label: string;
  href: string;
  variant: 'primary' | 'secondary' | 'outlined';
}

export interface HeroStat {
  value: string;
  label: string;
  accent: AccentTone;
}

export interface HeroBlockContent {
  badge?: string;
  headline: string;
  subheadline: string;
  showBrandEmblem: boolean;
  locationBadge?: string;
  imageUrl?: string;
  imageMediaId?: string;
  imageAlt?: string;
  ctaButtons: CtaButton[];
  stats: HeroStat[];
  typography?: SectionTypography;
}

export interface RichTextBlockContent {
  eyebrow?: string;
  heading: string;
  bodyHtml: string;
  tone: AccentTone;
  imageUrl?: string;
  imageMediaId?: string;
  imageAlt?: string;
  imageCaption?: string;
  typography?: SectionTypography;
}

export interface FeatureCardItem {
  title: string;
  description: string;
  badge?: string;
  accent: AccentTone;
  linkLabel?: string;
  linkHref?: string;
  imageUrl?: string;
  imageMediaId?: string;
  imageAlt?: string;
}

export interface FeatureCardsBlockContent {
  eyebrow?: string;
  heading: string;
  subtitle?: string;
  columns: 2 | 3 | 4;
  cards: FeatureCardItem[];
  typography?: SectionTypography;
}

export interface GalleryImageItem {
  mediaId?: string;
  url: string;
  alt: string;
  caption?: string;
}

export interface ImageGalleryBlockContent {
  heading?: string;
  caption?: string;
  images: GalleryImageItem[];
  typography?: SectionTypography;
}

export interface CtaBannerBlockContent {
  badge?: string;
  heading: string;
  body: string;
  primaryCta: {
    label: string;
    href: string;
  };
  tone: AccentTone;
  imageUrl?: string;
  imageMediaId?: string;
  imageAlt?: string;
  typography?: SectionTypography;
}

export interface TeamMemberItem {
  name: string;
  initials: string;
  role: string;
  bio: string;
  languages?: string;
  tags?: string[];
  accent: AccentTone;
  featured?: boolean;
  photoUrl?: string;
  photoMediaId?: string;
}

export interface TeamGridBlockContent {
  eyebrow?: string;
  heading: string;
  intro?: string;
  members: TeamMemberItem[];
  typography?: SectionTypography;
}

export type BlockContentMap = {
  hero: HeroBlockContent;
  rich_text: RichTextBlockContent;
  feature_cards: FeatureCardsBlockContent;
  image_gallery: ImageGalleryBlockContent;
  cta_banner: CtaBannerBlockContent;
  team_grid: TeamGridBlockContent;
};

export type BlockContent = BlockContentMap[SectionBlockType];

export interface Page {
  id: string;
  slug: string;
  title: string;
  description: string;
  isSystemPage: boolean;
  showInNav: boolean;
  navOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageSection {
  id: string;
  pageId: string;
  blockType: SectionBlockType;
  sortOrder: number;
  content: BlockContent;
  createdAt: string;
  updatedAt: string;
}

export interface PageSummaryDTO extends Page {
  sectionCount: number;
}

export interface NavPageDTO {
  id: string;
  slug: string;
  title: string;
  navOrder: number;
}

export interface PageWithSectionsDTO extends Page {
  sections: PageSection[];
}
