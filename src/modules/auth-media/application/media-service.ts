import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import {
  toMediaAssetDTO,
  type MediaAsset,
  type MediaAssetDTO,
  type MediaKind,
} from '../domain/entities';
import { inspectMediaBuffer } from '../domain/magic-bytes';
import type { BlobStore, MediaAssetRepository } from '../domain/repositories';
import { isValidUuid, sanitizeFilename, toIsoNoMs } from '../domain/value-objects';
import { mediaAltTextSchema } from './schemas';

export interface UploadMediaInput {
  buffer: Buffer;
  originalFilename: string;
  declaredMime: string;
  altText?: string;
  uploadedBy: string;
}

export interface ServedMedia {
  asset: MediaAsset;
  buffer: Buffer;
}

export class MediaService {
  constructor(
    private readonly repo: MediaAssetRepository,
    private readonly blobStore: BlobStore
  ) {}

  async upload(input: UploadMediaInput): Promise<MediaAssetDTO> {
    const altText = mediaAltTextSchema.parse(input.altText ?? '');
    const inspected = inspectMediaBuffer(
      input.buffer,
      input.declaredMime,
      input.originalFilename
    );

    const id = crypto.randomUUID();
    const storedFilename = `${id}.${inspected.extension}`;
    const safeOriginalName = sanitizeFilename(input.originalFilename, inspected.extension);

    await this.blobStore.write(storedFilename, input.buffer);

    try {
      const created = await this.repo.create({
        id,
        kind: inspected.kind,
        originalFilename: safeOriginalName,
        storedFilename,
        mimeType: inspected.mimeType,
        sizeBytes: input.buffer.length,
        altText,
        uploadedBy: input.uploadedBy,
        createdAt: toIsoNoMs(new Date()),
      });

      logger.info(
        {
          event: 'MediaAssetUploaded',
          mediaId: created.id,
          kind: created.kind,
          mimeType: created.mimeType,
          sizeBytes: created.sizeBytes,
          uploadedBy: input.uploadedBy,
        },
        'Media asset uploaded'
      );

      return toMediaAssetDTO(created);
    } catch (error) {
      // Roll back blob on disk so failed DB persistence never leaves orphaned files
      await this.blobStore.remove(storedFilename);
      throw error;
    }
  }

  async listAssets(kind?: MediaKind): Promise<MediaAssetDTO[]> {
    const items = await this.repo.listAll(kind);
    return items.map(toMediaAssetDTO);
  }

  async getAssetById(id: string): Promise<MediaAsset> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Media asset not found');
    }
    const asset = await this.repo.findById(id);
    if (!asset) {
      throw new NotFoundError('Media asset not found');
    }
    return asset;
  }

  async assertAssetKind(id: string, expectedKind: MediaKind): Promise<MediaAsset> {
    const asset = await this.getAssetById(id);
    if (asset.kind !== expectedKind) {
      throw new ValidationError(
        `Media asset kind mismatch: expected "${expectedKind}", got "${asset.kind}".`
      );
    }
    return asset;
  }

  async getAssetWithBuffer(id: string): Promise<ServedMedia> {
    const asset = await this.getAssetById(id);
    const exists = await this.blobStore.exists(asset.storedFilename);
    if (!exists) {
      throw new NotFoundError('Media file missing from storage');
    }
    const buffer = await this.blobStore.read(asset.storedFilename);
    return { asset, buffer };
  }

  async deleteAsset(id: string, deletedBy?: string): Promise<void> {
    const asset = await this.getAssetById(id);
    const deleted = await this.repo.deleteById(asset.id);
    if (!deleted) {
      throw new NotFoundError('Media asset not found');
    }
    await this.blobStore.remove(asset.storedFilename);
    logger.info(
      { event: 'MediaAssetDeleted', mediaId: asset.id, deletedBy },
      'Media asset deleted'
    );
  }
}
