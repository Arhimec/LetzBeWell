import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, toIsoNoMs, type MediaService } from '@/modules/auth-media';
import { sanitizeRichHtml } from '@/modules/page-cms';
import type { ResourceDTO, ResourceEntity, ResourceType } from '../domain/entities';
import type { ResourceRepository } from '../domain/repositories';
import { cleanupMediaAssetIfUnused, type MediaCleanupDependencies } from './media-cleanup';
import {
  createResourceSchema,
  updateResourceSchema,
  validateExternalHttpUrl,
} from './schemas';

function sanitizeAndAssertArticleHtml(raw: string | null | undefined): string {
  if (!raw || raw.trim().length === 0) {
    throw new ValidationError('Article HTML body is required for article resources');
  }
  const sanitized = sanitizeRichHtml(raw);
  const plainText = sanitized
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  if (plainText.length === 0) {
    throw new ValidationError('Article content cannot be empty after sanitization');
  }
  return sanitized;
}

export class ResourceService {
  constructor(
    private readonly resourceRepo: ResourceRepository,
    private readonly mediaService: MediaService,
    private readonly cleanupDeps: MediaCleanupDependencies
  ) {}

  async listResources(type?: ResourceType): Promise<ResourceDTO[]> {
    return this.resourceRepo.list(type);
  }

  async getResourceById(id: string): Promise<ResourceDTO> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Resource not found');
    }
    const resource = await this.resourceRepo.findById(id);
    if (!resource) {
      throw new NotFoundError('Resource not found');
    }
    return resource;
  }

  async createResource(rawInput: unknown, editorId: string): Promise<ResourceDTO> {
    const parsed = createResourceSchema.parse(rawInput);
    const now = toIsoNoMs(new Date());
    const publishedAt = parsed.publishedAt ? toIsoNoMs(new Date(parsed.publishedAt)) : now;

    let articleHtml: string | null = null;
    let externalUrl: string | null = null;
    let mediaAssetId: string | null = null;
    let altText = parsed.altText;

    if (parsed.type === 'article') {
      articleHtml = sanitizeAndAssertArticleHtml(parsed.articleHtml);
    } else if (parsed.type === 'link') {
      externalUrl = validateExternalHttpUrl(parsed.externalUrl ?? '');
    } else if (parsed.type === 'file') {
      if (!parsed.mediaAssetId) {
        throw new ValidationError('mediaAssetId is required for file resources');
      }
      await this.mediaService.assertAssetKind(parsed.mediaAssetId, 'document');
      mediaAssetId = parsed.mediaAssetId;
    } else if (parsed.type === 'picture') {
      if (!parsed.mediaAssetId) {
        throw new ValidationError('mediaAssetId is required for picture resources');
      }
      const asset = await this.mediaService.assertAssetKind(parsed.mediaAssetId, 'image');
      mediaAssetId = parsed.mediaAssetId;
      altText = altText || asset.altText;
    }

    const record: ResourceEntity = {
      id: crypto.randomUUID(),
      type: parsed.type,
      title: parsed.title,
      summary: parsed.summary,
      tag: parsed.tag,
      badge: parsed.badge,
      author: parsed.author,
      publishedAt,
      articleHtml,
      externalUrl,
      mediaAssetId,
      altText,
      createdAt: now,
      updatedAt: now,
    };

    const created = await this.resourceRepo.create(record);
    logger.info(
      { event: 'ResourceCreated', resourceId: created.id, type: created.type, editorId },
      'Educational resource created'
    );
    return created;
  }

  async updateResource(id: string, rawInput: unknown, editorId: string): Promise<ResourceDTO> {
    const existing = await this.getResourceById(id);
    const parsed = updateResourceSchema.parse(rawInput);

    const patch: Parameters<ResourceRepository['update']>[1] = {
      updatedAt: toIsoNoMs(new Date()),
    };

    if (parsed.title !== undefined) patch.title = parsed.title;
    if (parsed.summary !== undefined) patch.summary = parsed.summary;
    if (parsed.tag !== undefined) patch.tag = parsed.tag;
    if (parsed.badge !== undefined) patch.badge = parsed.badge;
    if (parsed.author !== undefined) patch.author = parsed.author;
    if (parsed.publishedAt !== undefined) {
      patch.publishedAt = toIsoNoMs(new Date(parsed.publishedAt));
    }
    if (parsed.altText !== undefined) patch.altText = parsed.altText;

    let replacedMediaId: string | null = null;

    if (existing.type === 'article') {
      if (parsed.articleHtml !== undefined) {
        patch.articleHtml = sanitizeAndAssertArticleHtml(parsed.articleHtml);
      }
    } else if (existing.type === 'link') {
      if (parsed.externalUrl !== undefined) {
        patch.externalUrl = validateExternalHttpUrl(parsed.externalUrl ?? '');
      }
    } else if (existing.type === 'file' || existing.type === 'picture') {
      if (parsed.mediaAssetId !== undefined) {
        if (!parsed.mediaAssetId) {
          throw new ValidationError(`mediaAssetId is required for ${existing.type} resources`);
        }
        const expectedKind = existing.type === 'file' ? 'document' : 'image';
        await this.mediaService.assertAssetKind(parsed.mediaAssetId, expectedKind);
        if (existing.mediaAssetId && existing.mediaAssetId !== parsed.mediaAssetId) {
          replacedMediaId = existing.mediaAssetId;
        }
        patch.mediaAssetId = parsed.mediaAssetId;
      }
    }

    const updated = await this.resourceRepo.update(existing.id, patch);
    if (!updated) {
      throw new NotFoundError('Resource not found');
    }

    if (replacedMediaId) {
      await cleanupMediaAssetIfUnused(replacedMediaId, this.cleanupDeps, editorId);
    }

    logger.info(
      { event: 'ResourceUpdated', resourceId: updated.id, type: updated.type, editorId },
      'Educational resource updated'
    );
    return updated;
  }

  async deleteResource(id: string, editorId: string): Promise<void> {
    const existing = await this.getResourceById(id);
    const deleted = await this.resourceRepo.deleteById(existing.id);
    if (!deleted) {
      throw new NotFoundError('Resource not found');
    }

    await cleanupMediaAssetIfUnused(existing.mediaAssetId, this.cleanupDeps, editorId);

    logger.info(
      { event: 'ResourceDeleted', resourceId: existing.id, type: existing.type, editorId },
      'Educational resource deleted'
    );
  }
}
