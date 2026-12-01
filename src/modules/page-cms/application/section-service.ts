import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, toIsoNoMs } from '@/modules/auth-media';
import type { PageSection } from '../domain/entities';
import type { PageSectionRepository } from '../domain/repositories';
import {
  createSectionSchema,
  reorderSectionsSchema,
  updateSectionSchema,
  validateAndSanitizeBlockContent,
} from './block-schemas';
import type { PageCmsService } from './page-service';

export class SectionCmsService {
  constructor(
    private readonly pageService: PageCmsService,
    private readonly sections: PageSectionRepository
  ) {}

  async addSection(
    slugOrId: string,
    rawInput: unknown,
    editorId?: string
  ): Promise<{ section: PageSection; sections: PageSection[] }> {
    const page = await this.pageService.resolvePage(slugOrId);
    const parsed = createSectionSchema.parse(rawInput);
    const sanitizedContent = validateAndSanitizeBlockContent(parsed.blockType, parsed.content);

    const now = toIsoNoMs(new Date());
    const result = await this.sections.createAtOrder(
      {
        id: crypto.randomUUID(),
        pageId: page.id,
        blockType: parsed.blockType,
        content: sanitizedContent,
        createdAt: now,
        updatedAt: now,
      },
      parsed.insertAfterSectionId
    );

    logger.info(
      {
        event: 'SectionAdded',
        pageId: page.id,
        sectionId: result.created.id,
        blockType: result.created.blockType,
        sortOrder: result.created.sortOrder,
        editorId,
      },
      'CMS section added'
    );

    return { section: result.created, sections: result.sections };
  }

  async updateSection(
    sectionId: string,
    rawInput: unknown,
    editorId?: string
  ): Promise<PageSection> {
    if (!isValidUuid(sectionId)) {
      throw new NotFoundError('Section not found');
    }

    const existing = await this.sections.findById(sectionId);
    if (!existing) {
      throw new NotFoundError('Section not found');
    }

    const parsed = updateSectionSchema.parse(rawInput);
    const targetBlockType = parsed.blockType ?? existing.blockType;
    const sanitizedContent = validateAndSanitizeBlockContent(targetBlockType, parsed.content);

    const updated = await this.sections.update(existing.id, {
      blockType: targetBlockType,
      content: sanitizedContent,
      updatedAt: toIsoNoMs(new Date()),
    });

    if (!updated) {
      throw new NotFoundError('Section not found');
    }

    logger.info(
      {
        event: 'SectionUpdated',
        pageId: updated.pageId,
        sectionId: updated.id,
        blockType: updated.blockType,
        editorId,
      },
      'CMS section updated'
    );

    return updated;
  }

  async deleteSection(
    sectionId: string,
    editorId?: string
  ): Promise<{ pageId: string; sections: PageSection[] }> {
    if (!isValidUuid(sectionId)) {
      throw new NotFoundError('Section not found');
    }

    const result = await this.sections.deleteAndCompact(sectionId);
    if (!result) {
      throw new NotFoundError('Section not found');
    }

    logger.info(
      { event: 'SectionDeleted', pageId: result.pageId, sectionId, editorId },
      'CMS section deleted'
    );

    return result;
  }

  async reorderSections(
    slugOrId: string,
    rawInput: unknown,
    editorId?: string
  ): Promise<PageSection[]> {
    const page = await this.pageService.resolvePage(slugOrId);
    const parsed = reorderSectionsSchema.parse(rawInput);

    // Check for duplicate section IDs up front
    const uniqueIds = new Set(parsed.orderedSectionIds);
    if (uniqueIds.size !== parsed.orderedSectionIds.length) {
      throw new ValidationError('Duplicate section IDs are not allowed when reordering.');
    }

    const existing = await this.sections.findByPageId(page.id);
    if (existing.length !== parsed.orderedSectionIds.length) {
      throw new ValidationError(
        'Reorder list must include every section currently on this page.'
      );
    }

    const existingIds = new Set(existing.map((s) => s.id));
    for (const id of parsed.orderedSectionIds) {
      if (!existingIds.has(id)) {
        throw new ValidationError(`Section "${id}" does not belong to page "${page.slug}".`);
      }
    }

    if (existing.length <= 1) {
      return existing;
    }

    const updated = await this.sections.reorderTransaction(
      page.id,
      parsed.orderedSectionIds,
      toIsoNoMs(new Date())
    );

    logger.info(
      {
        event: 'SectionsReordered',
        pageId: page.id,
        count: updated.length,
        editorId,
      },
      'CMS sections reordered'
    );

    return updated;
  }
}
