import path from 'node:path';
import { Storage } from '@google-cloud/storage';
import { ValidationError } from '@/lib/errors';
import type { BlobStore } from '../domain/repositories';

export interface GcsFileLike {
  save(data: Buffer, options?: { resumable?: boolean }): Promise<void>;
  download(): Promise<[Buffer]>;
  delete(options?: { ignoreNotFound?: boolean }): Promise<unknown>;
  exists(): Promise<[boolean]>;
}

export interface GcsBucketLike {
  file(name: string): GcsFileLike;
}

/**
 * Persistent Cloud Storage implementation of BlobStore for Google Cloud Run.
 * Uses Application Default Credentials (Cloud Run service account) automatically.
 */
export class GcsBlobStore implements BlobStore {
  private readonly bucket: GcsBucketLike;
  private readonly prefix: string;

  constructor(bucketNameOrInstance: string | GcsBucketLike, prefix = 'uploads') {
    this.prefix = prefix.replace(/^\/+|\/+$/g, '');
    if (typeof bucketNameOrInstance === 'string') {
      const storage = new Storage();
      this.bucket = storage.bucket(bucketNameOrInstance) as unknown as GcsBucketLike;
    } else {
      this.bucket = bucketNameOrInstance;
    }
  }

  private resolveObjectKey(storedFilename: string): string {
    const safeName = path.basename(storedFilename);
    if (!safeName || safeName !== storedFilename || safeName.includes('..')) {
      throw new ValidationError('Invalid stored filename');
    }
    return this.prefix ? `${this.prefix}/${safeName}` : safeName;
  }

  async write(storedFilename: string, data: Buffer): Promise<void> {
    const objectKey = this.resolveObjectKey(storedFilename);
    await this.bucket.file(objectKey).save(data, { resumable: false });
  }

  async read(storedFilename: string): Promise<Buffer> {
    const objectKey = this.resolveObjectKey(storedFilename);
    const [buffer] = await this.bucket.file(objectKey).download();
    return buffer;
  }

  async remove(storedFilename: string): Promise<void> {
    const objectKey = this.resolveObjectKey(storedFilename);
    await this.bucket.file(objectKey).delete({ ignoreNotFound: true });
  }

  async exists(storedFilename: string): Promise<boolean> {
    const objectKey = this.resolveObjectKey(storedFilename);
    const [found] = await this.bucket.file(objectKey).exists();
    return Boolean(found);
  }
}
