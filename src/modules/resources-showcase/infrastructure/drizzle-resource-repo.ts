import { desc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { mediaAssets, resources } from '@/db/schema';
import {
  toResourceDTO,
  type ResourceDTO,
  type ResourceEntity,
  type ResourceMediaMeta,
  type ResourceType,
} from '../domain/entities';
import type { ResourceRepository } from '../domain/repositories';

interface ResourceJoinRow {
  resource: typeof resources.$inferSelect;
  media: {
    id: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    altText: string;
  } | null;
}

function mapJoinRow(row: ResourceJoinRow): ResourceDTO {
  const media: ResourceMediaMeta | null =
    row.media && row.media.id
      ? {
          id: row.media.id,
          originalFilename: row.media.originalFilename,
          mimeType: row.media.mimeType,
          sizeBytes: row.media.sizeBytes,
          altText: row.media.altText,
        }
      : null;

  return toResourceDTO(row.resource, media);
}

export class DrizzleResourceRepository implements ResourceRepository {
  constructor(private readonly db: AppDatabase) {}

  async list(type?: ResourceType): Promise<ResourceDTO[]> {
    const baseQuery = this.db
      .select({
        resource: resources,
        media: {
          id: mediaAssets.id,
          originalFilename: mediaAssets.originalFilename,
          mimeType: mediaAssets.mimeType,
          sizeBytes: mediaAssets.sizeBytes,
          altText: mediaAssets.altText,
        },
      })
      .from(resources)
      .leftJoin(mediaAssets, eq(resources.mediaAssetId, mediaAssets.id));

    const rows = type
      ? await baseQuery
          .where(eq(resources.type, type))
          .orderBy(desc(resources.publishedAt), desc(resources.createdAt))
      : await baseQuery.orderBy(desc(resources.publishedAt), desc(resources.createdAt));

    return rows.map((row) => mapJoinRow(row));
  }

  async findById(id: string): Promise<ResourceDTO | null> {
    const rows = await this.db
      .select({
        resource: resources,
        media: {
          id: mediaAssets.id,
          originalFilename: mediaAssets.originalFilename,
          mimeType: mediaAssets.mimeType,
          sizeBytes: mediaAssets.sizeBytes,
          altText: mediaAssets.altText,
        },
      })
      .from(resources)
      .leftJoin(mediaAssets, eq(resources.mediaAssetId, mediaAssets.id))
      .where(eq(resources.id, id))
      .limit(1);

    const first = rows[0];
    return first ? mapJoinRow(first) : null;
  }

  async countAll(): Promise<number> {
    const rows = await this.db.select({ count: sql<number>`count(*)` }).from(resources);
    return Number(rows[0]?.count ?? 0);
  }

  async countByMediaAssetId(mediaAssetId: string): Promise<number> {
    const rows = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(resources)
      .where(eq(resources.mediaAssetId, mediaAssetId));
    return Number(rows[0]?.count ?? 0);
  }

  async create(record: ResourceEntity): Promise<ResourceDTO> {
    await this.db.insert(resources).values(record);
    const created = await this.findById(record.id);
    if (!created) {
      throw new Error(`Failed to reload created resource ${record.id}`);
    }
    return created;
  }

  async update(
    id: string,
    patch: Partial<
      Pick<
        ResourceEntity,
        | 'title'
        | 'summary'
        | 'tag'
        | 'badge'
        | 'author'
        | 'publishedAt'
        | 'articleHtml'
        | 'externalUrl'
        | 'mediaAssetId'
        | 'altText'
        | 'updatedAt'
      >
    >
  ): Promise<ResourceDTO | null> {
    const updated = await this.db
      .update(resources)
      .set(patch)
      .where(eq(resources.id, id))
      .returning({ id: resources.id });

    if (updated.length === 0) {
      return null;
    }
    return this.findById(id);
  }

  async deleteById(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(resources)
      .where(eq(resources.id, id))
      .returning({ id: resources.id });
    return deleted.length > 0;
  }
}
