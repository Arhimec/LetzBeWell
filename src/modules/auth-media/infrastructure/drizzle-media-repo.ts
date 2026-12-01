import { desc, eq } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { mediaAssets } from '@/db/schema';
import type { MediaAsset, MediaKind } from '../domain/entities';
import type { MediaAssetRepository } from '../domain/repositories';

export class DrizzleMediaAssetRepository implements MediaAssetRepository {
  constructor(private readonly db: AppDatabase) {}

  async create(asset: MediaAsset): Promise<MediaAsset> {
    this.db.insert(mediaAssets).values(asset).run();
    return asset;
  }

  async findById(id: string): Promise<MediaAsset | null> {
    const row = this.db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).get();
    return row ?? null;
  }

  async listAll(kind?: MediaKind): Promise<MediaAsset[]> {
    if (kind) {
      return this.db
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.kind, kind))
        .orderBy(desc(mediaAssets.createdAt))
        .all();
    }
    return this.db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)).all();
  }

  async deleteById(id: string): Promise<boolean> {
    const result = this.db.delete(mediaAssets).where(eq(mediaAssets.id, id)).run();
    return result.changes > 0;
  }
}
