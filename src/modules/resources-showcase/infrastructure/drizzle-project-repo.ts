import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { mediaAssets, projectPhotos, projects } from '@/db/schema';
import {
  toProjectPhotoDTO,
  toProjectSummaryDTO,
  type ProjectDetailDTO,
  type ProjectEntity,
  type ProjectPhotoDTO,
  type ProjectPhotoEntity,
  type ProjectStatus,
  type ProjectSummaryDTO,
} from '../domain/entities';
import type { ProjectPhotoRepository, ProjectRepository } from '../domain/repositories';

export class DrizzleProjectPhotoRepository implements ProjectPhotoRepository {
  constructor(private readonly db: AppDatabase) {}

  async listByProjectId(projectId: string): Promise<ProjectPhotoDTO[]> {
    const rows = await this.db
      .select({
        photo: projectPhotos,
        altText: mediaAssets.altText,
      })
      .from(projectPhotos)
      .leftJoin(mediaAssets, eq(projectPhotos.mediaAssetId, mediaAssets.id))
      .where(eq(projectPhotos.projectId, projectId))
      .orderBy(asc(projectPhotos.sortOrder), asc(projectPhotos.createdAt));

    return rows.map((row) => toProjectPhotoDTO(row.photo, row.altText ?? ''));
  }

  async findById(projectId: string, photoId: string): Promise<ProjectPhotoEntity | null> {
    const rows = await this.db
      .select()
      .from(projectPhotos)
      .where(and(eq(projectPhotos.projectId, projectId), eq(projectPhotos.id, photoId)))
      .limit(1);
    return rows[0] ?? null;
  }

  async getNextSortOrder(projectId: string): Promise<number> {
    const rows = await this.db
      .select({ maxOrder: sql<number | null>`max(${projectPhotos.sortOrder})` })
      .from(projectPhotos)
      .where(eq(projectPhotos.projectId, projectId));
    const currentMax = rows[0]?.maxOrder;
    return currentMax === null || currentMax === undefined ? 0 : Number(currentMax) + 1;
  }

  async countByMediaAssetId(mediaAssetId: string): Promise<number> {
    const rows = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(projectPhotos)
      .where(eq(projectPhotos.mediaAssetId, mediaAssetId));
    return Number(rows[0]?.count ?? 0);
  }

  async create(record: ProjectPhotoEntity): Promise<ProjectPhotoDTO> {
    await this.db.insert(projectPhotos).values(record);
    const mediaRows = await this.db
      .select({ altText: mediaAssets.altText })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, record.mediaAssetId))
      .limit(1);
    return toProjectPhotoDTO(record, mediaRows[0]?.altText ?? '');
  }

  async deleteById(projectId: string, photoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(projectPhotos)
      .where(and(eq(projectPhotos.projectId, projectId), eq(projectPhotos.id, photoId)))
      .returning({ id: projectPhotos.id });
    return deleted.length > 0;
  }
}

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(
    private readonly db: AppDatabase,
    private readonly photoRepo: ProjectPhotoRepository
  ) {}

  async list(options?: { status?: ProjectStatus; featured?: boolean }): Promise<ProjectSummaryDTO[]> {
    const effectiveStatus = options?.featured ? 'present' : options?.status;

    const projectRows = effectiveStatus
      ? await this.db
          .select()
          .from(projects)
          .where(eq(projects.status, effectiveStatus))
          .orderBy(desc(projects.createdAt))
      : await this.db.select().from(projects).orderBy(desc(projects.createdAt));

    const limitedRows = options?.featured ? projectRows.slice(0, 2) : projectRows;

    const countRows = await this.db
      .select({
        projectId: projectPhotos.projectId,
        count: sql<number>`count(*)`,
      })
      .from(projectPhotos)
      .groupBy(projectPhotos.projectId);

    const countsByProject = new Map<string, number>();
    for (const row of countRows) {
      countsByProject.set(row.projectId, Number(row.count));
    }

    return limitedRows.map((project) =>
      toProjectSummaryDTO(project, countsByProject.get(project.id) ?? 0)
    );
  }

  async findById(id: string): Promise<ProjectDetailDTO | null> {
    const rows = await this.db.select().from(projects).where(eq(projects.id, id)).limit(1);
    const project = rows[0];
    if (!project) {
      return null;
    }
    const photos = await this.photoRepo.listByProjectId(project.id);
    return {
      ...toProjectSummaryDTO(project, photos.length),
      photos,
    };
  }

  async countAll(): Promise<number> {
    const rows = await this.db.select({ count: sql<number>`count(*)` }).from(projects);
    return Number(rows[0]?.count ?? 0);
  }

  async countByCoverMediaId(mediaAssetId: string): Promise<number> {
    const rows = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(projects)
      .where(eq(projects.coverMediaId, mediaAssetId));
    return Number(rows[0]?.count ?? 0);
  }

  async create(record: ProjectEntity): Promise<ProjectDetailDTO> {
    await this.db.insert(projects).values(record);
    return {
      ...toProjectSummaryDTO(record, 0),
      photos: [],
    };
  }

  async update(
    id: string,
    patch: Partial<
      Pick<
        ProjectEntity,
        | 'title'
        | 'status'
        | 'beneficiary'
        | 'location'
        | 'dateLabel'
        | 'summary'
        | 'impact'
        | 'presetTheme'
        | 'coverMediaId'
        | 'updatedAt'
      >
    >
  ): Promise<ProjectDetailDTO | null> {
    const updated = await this.db
      .update(projects)
      .set(patch)
      .where(eq(projects.id, id))
      .returning({ id: projects.id });

    if (updated.length === 0) {
      return null;
    }
    return this.findById(id);
  }

  async deleteById(id: string): Promise<{ deleted: boolean; orphanedMediaIds: string[] }> {
    const existing = await this.db.select().from(projects).where(eq(projects.id, id)).limit(1);
    const project = existing[0];
    if (!project) {
      return { deleted: false, orphanedMediaIds: [] };
    }

    const photos = await this.photoRepo.listByProjectId(id);
    const mediaIds = new Set<string>();
    if (project.coverMediaId) {
      mediaIds.add(project.coverMediaId);
    }
    for (const photo of photos) {
      mediaIds.add(photo.mediaAssetId);
    }

    const deleted = await this.db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ id: projects.id });

    return {
      deleted: deleted.length > 0,
      orphanedMediaIds: Array.from(mediaIds),
    };
  }
}
