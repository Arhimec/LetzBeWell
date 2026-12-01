import fs from 'node:fs/promises';
import path from 'node:path';
import type { BlobStore } from '../domain/repositories';
import { ValidationError } from '@/lib/errors';

export class LocalDiskBlobStore implements BlobStore {
  private readonly baseDir: string;

  constructor(uploadDir: string) {
    this.baseDir = path.resolve(uploadDir);
  }

  private resolveSafePath(storedFilename: string): string {
    const safeName = path.basename(storedFilename);
    if (!safeName || safeName !== storedFilename || safeName.includes('..')) {
      throw new ValidationError('Invalid stored filename');
    }
    return path.join(this.baseDir, safeName);
  }

  async write(storedFilename: string, data: Buffer): Promise<void> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const fullPath = this.resolveSafePath(storedFilename);
    await fs.writeFile(fullPath, data, { mode: 0o640 });
  }

  async read(storedFilename: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(storedFilename);
    return fs.readFile(fullPath);
  }

  async remove(storedFilename: string): Promise<void> {
    const fullPath = this.resolveSafePath(storedFilename);
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        throw err;
      }
    }
  }

  async exists(storedFilename: string): Promise<boolean> {
    const fullPath = this.resolveSafePath(storedFilename);
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}
