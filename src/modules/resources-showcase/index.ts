import { getDatabaseHandle } from '@/db/client';
import { createMediaService } from '@/modules/auth-media';
import { cleanupMediaAssetIfUnused, type MediaCleanupDependencies } from './application/media-cleanup';
import { ProjectService } from './application/project-service';
import { ResourceService } from './application/resource-service';
import {
  attachProjectPhotoSchema,
  createProjectSchema,
  createResourceSchema,
  projectStatusQuerySchema,
  projectThemeSchema,
  resourceTypeQuerySchema,
  updateProjectSchema,
  updateResourceSchema,
  validateExternalHttpUrl,
} from './application/schemas';
import { seedInitialShowcase } from './application/seed-showcase';
import {
  DrizzleProjectPhotoRepository,
  DrizzleProjectRepository,
} from './infrastructure/drizzle-project-repo';
import { DrizzleResourceRepository } from './infrastructure/drizzle-resource-repo';

export {
  PROJECT_STATUSES,
  PROJECT_THEMES,
  RESOURCE_TYPES,
  toProjectPhotoDTO,
  toProjectSummaryDTO,
  toResourceDTO,
  type ProjectDetailDTO,
  type ProjectEntity,
  type ProjectPhotoDTO,
  type ProjectPhotoEntity,
  type ProjectStatus,
  type ProjectSummaryDTO,
  type ProjectTheme,
  type ResourceDTO,
  type ResourceEntity,
  type ResourceMediaMeta,
  type ResourceType,
} from './domain/entities';
export type {
  ProjectPhotoRepository,
  ProjectRepository,
  ResourceRepository,
} from './domain/repositories';
export {
  attachProjectPhotoSchema,
  createProjectSchema,
  createResourceSchema,
  projectStatusQuerySchema,
  projectThemeSchema,
  resourceTypeQuerySchema,
  updateProjectSchema,
  updateResourceSchema,
  validateExternalHttpUrl,
};
export { cleanupMediaAssetIfUnused, type MediaCleanupDependencies };
export { ResourceService };
export { ProjectService };
export { seedInitialShowcase };
export { DrizzleResourceRepository, DrizzleProjectRepository, DrizzleProjectPhotoRepository };

export function createResourcesShowcaseServices() {
  const { db } = getDatabaseHandle();
  const mediaService = createMediaService();
  const resourceRepo = new DrizzleResourceRepository(db);
  const projectPhotoRepo = new DrizzleProjectPhotoRepository(db);
  const projectRepo = new DrizzleProjectRepository(db, projectPhotoRepo);

  const cleanupDeps: MediaCleanupDependencies = {
    resourceRepo,
    projectRepo,
    projectPhotoRepo,
    mediaService,
  };

  const resourceService = new ResourceService(resourceRepo, mediaService, cleanupDeps);
  const projectService = new ProjectService(
    projectRepo,
    projectPhotoRepo,
    mediaService,
    cleanupDeps
  );

  return {
    resourceRepo,
    projectRepo,
    projectPhotoRepo,
    resourceService,
    projectService,
    seedInitialShowcase: () =>
      seedInitialShowcase(resourceRepo, resourceService, projectRepo, projectService),
  };
}
