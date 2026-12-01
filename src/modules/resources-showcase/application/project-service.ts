import crypto from 'node:crypto';
import { NotFoundError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, toIsoNoMs, type MediaService } from '@/modules/auth-media';
import type {
  ProjectDetailDTO,
  ProjectEntity,
  ProjectPhotoDTO,
  ProjectStatus,
  ProjectSummaryDTO,
} from '../domain/entities';
import type { ProjectPhotoRepository, ProjectRepository } from '../domain/repositories';
import { cleanupMediaAssetIfUnused, type MediaCleanupDependencies } from './media-cleanup';
import {
  attachProjectPhotoSchema,
  createProjectSchema,
  updateProjectSchema,
} from './schemas';

export class ProjectService {
  constructor(
    private readonly projectRepo: ProjectRepository,
    private readonly photoRepo: ProjectPhotoRepository,
    private readonly mediaService: MediaService,
    private readonly cleanupDeps: MediaCleanupDependencies
  ) {}

  async listProjects(options?: {
    status?: ProjectStatus;
    featured?: boolean;
  }): Promise<ProjectSummaryDTO[]> {
    return this.projectRepo.list(options);
  }

  async getProjectById(id: string): Promise<ProjectDetailDTO> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Project not found');
    }
    const project = await this.projectRepo.findById(id);
    if (!project) {
      throw new NotFoundError('Project not found');
    }
    return project;
  }

  async createProject(rawInput: unknown, editorId: string): Promise<ProjectDetailDTO> {
    const parsed = createProjectSchema.parse(rawInput);

    if (parsed.coverMediaId) {
      await this.mediaService.assertAssetKind(parsed.coverMediaId, 'image');
    }

    const now = toIsoNoMs(new Date());
    const record: ProjectEntity = {
      id: crypto.randomUUID(),
      title: parsed.title,
      status: parsed.status,
      beneficiary: parsed.beneficiary,
      location: parsed.location,
      dateLabel: parsed.dateLabel,
      summary: parsed.summary,
      impact: parsed.impact,
      presetTheme: parsed.presetTheme,
      coverMediaId: parsed.coverMediaId ?? null,
      createdAt: now,
      updatedAt: now,
    };

    const created = await this.projectRepo.create(record);
    logger.info(
      { event: 'ProjectCreated', projectId: created.id, status: created.status, editorId },
      'Showcase project created'
    );
    return created;
  }

  async updateProject(id: string, rawInput: unknown, editorId: string): Promise<ProjectDetailDTO> {
    const existing = await this.getProjectById(id);
    const parsed = updateProjectSchema.parse(rawInput);

    if (parsed.coverMediaId) {
      await this.mediaService.assertAssetKind(parsed.coverMediaId, 'image');
    }

    const patch: Parameters<ProjectRepository['update']>[1] = {
      updatedAt: toIsoNoMs(new Date()),
    };

    if (parsed.title !== undefined) patch.title = parsed.title;
    if (parsed.status !== undefined) patch.status = parsed.status;
    if (parsed.beneficiary !== undefined) patch.beneficiary = parsed.beneficiary;
    if (parsed.location !== undefined) patch.location = parsed.location;
    if (parsed.dateLabel !== undefined) patch.dateLabel = parsed.dateLabel;
    if (parsed.summary !== undefined) patch.summary = parsed.summary;
    if (parsed.impact !== undefined) patch.impact = parsed.impact;
    if (parsed.presetTheme !== undefined) patch.presetTheme = parsed.presetTheme;
    if (parsed.coverMediaId !== undefined) patch.coverMediaId = parsed.coverMediaId;

    const replacedCoverId =
      parsed.coverMediaId !== undefined &&
      existing.coverMediaId &&
      existing.coverMediaId !== parsed.coverMediaId
        ? existing.coverMediaId
        : null;

    const updated = await this.projectRepo.update(existing.id, patch);
    if (!updated) {
      throw new NotFoundError('Project not found');
    }

    if (replacedCoverId) {
      await cleanupMediaAssetIfUnused(replacedCoverId, this.cleanupDeps, editorId);
    }

    logger.info(
      { event: 'ProjectUpdated', projectId: updated.id, status: updated.status, editorId },
      'Showcase project updated'
    );
    return updated;
  }

  async deleteProject(id: string, editorId: string): Promise<void> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Project not found');
    }
    const { deleted, orphanedMediaIds } = await this.projectRepo.deleteById(id);
    if (!deleted) {
      throw new NotFoundError('Project not found');
    }

    for (const mediaId of orphanedMediaIds) {
      await cleanupMediaAssetIfUnused(mediaId, this.cleanupDeps, editorId);
    }

    logger.info(
      {
        event: 'ProjectDeleted',
        projectId: id,
        checkedMediaCount: orphanedMediaIds.length,
        editorId,
      },
      'Showcase project deleted'
    );
  }

  async attachPhoto(
    projectId: string,
    rawInput: unknown,
    editorId: string
  ): Promise<{ photo: ProjectPhotoDTO; project: ProjectDetailDTO }> {
    const project = await this.getProjectById(projectId);
    const parsed = attachProjectPhotoSchema.parse(rawInput);

    await this.mediaService.assertAssetKind(parsed.mediaAssetId, 'image');

    const sortOrder = await this.photoRepo.getNextSortOrder(project.id);
    const now = toIsoNoMs(new Date());

    const photo = await this.photoRepo.create({
      id: crypto.randomUUID(),
      projectId: project.id,
      mediaAssetId: parsed.mediaAssetId,
      caption: parsed.caption,
      sortOrder,
      createdAt: now,
    });

    const shouldUpdateCover = parsed.setAsCover || project.coverMediaId === null;
    if (shouldUpdateCover) {
      await this.projectRepo.update(project.id, {
        coverMediaId: parsed.mediaAssetId,
        updatedAt: now,
      });
    }

    const updatedProject = await this.getProjectById(project.id);
    logger.info(
      {
        event: 'ProjectPhotoAttached',
        projectId: project.id,
        photoId: photo.id,
        setAsCover: shouldUpdateCover,
        editorId,
      },
      'Photo attached to project gallery'
    );

    return { photo, project: updatedProject };
  }

  async removePhoto(
    projectId: string,
    photoId: string,
    editorId: string
  ): Promise<ProjectDetailDTO> {
    const project = await this.getProjectById(projectId);
    if (!isValidUuid(photoId)) {
      throw new NotFoundError('Project photo not found');
    }

    const existingPhoto = await this.photoRepo.findById(project.id, photoId);
    if (!existingPhoto) {
      throw new NotFoundError('Project photo not found');
    }

    const deleted = await this.photoRepo.deleteById(project.id, photoId);
    if (!deleted) {
      throw new NotFoundError('Project photo not found');
    }

    if (project.coverMediaId === existingPhoto.mediaAssetId) {
      const remaining = await this.photoRepo.listByProjectId(project.id);
      const nextCoverId = remaining[0]?.mediaAssetId ?? null;
      await this.projectRepo.update(project.id, {
        coverMediaId: nextCoverId,
        updatedAt: toIsoNoMs(new Date()),
      });
    }

    await cleanupMediaAssetIfUnused(existingPhoto.mediaAssetId, this.cleanupDeps, editorId);

    const updatedProject = await this.getProjectById(project.id);
    logger.info(
      {
        event: 'ProjectPhotoRemoved',
        projectId: project.id,
        photoId,
        editorId,
      },
      'Photo removed from project gallery'
    );

    return updatedProject;
  }
}
