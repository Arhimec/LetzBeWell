import type {
  BlockContent,
  NavPageDTO,
  Page,
  PageSection,
  PageSummaryDTO,
  SectionBlockType,
} from './entities';

export interface PageRepository {
  findAllSummaries(): Promise<PageSummaryDTO[]>;
  findNavPages(): Promise<NavPageDTO[]>;
  findById(id: string): Promise<Page | null>;
  findBySlug(slug: string): Promise<Page | null>;
  create(page: Page): Promise<Page>;
  update(
    id: string,
    patch: Partial<Pick<Page, 'slug' | 'title' | 'description' | 'showInNav' | 'navOrder' | 'updatedAt'>>
  ): Promise<Page | null>;
  deleteById(id: string): Promise<boolean>;
}

export interface CreateSectionRecord {
  id: string;
  pageId: string;
  blockType: SectionBlockType;
  content: BlockContent;
  createdAt: string;
  updatedAt: string;
}

export interface PageSectionRepository {
  findByPageId(pageId: string): Promise<PageSection[]>;
  findById(id: string): Promise<PageSection | null>;
  createAtOrder(
    section: CreateSectionRecord,
    insertAfterSectionId?: string
  ): Promise<{ created: PageSection; sections: PageSection[] }>;
  update(
    id: string,
    patch: { blockType?: SectionBlockType; content: BlockContent; updatedAt: string }
  ): Promise<PageSection | null>;
  deleteAndCompact(id: string): Promise<{ pageId: string; sections: PageSection[] } | null>;
  reorderTransaction(
    pageId: string,
    orderedSectionIds: string[],
    updatedAt: string
  ): Promise<PageSection[]>;
}
