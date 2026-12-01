import { NotFoundError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import type { MediaService } from '@/modules/auth-media';
import type {
  ProjectPhotoRepository,
  ProjectRepository,
  ResourceRepository,
} from '../domain/repositories';

export interface MediaCleanupDependencies {
  resourceRepo: ResourceRepository;
  projectRepo: ProjectRepository;
  projectPhotoRepo: ProjectPhotoRepository;
  mediaService: MediaService;
}

/**
 * Deletes a MediaAsset (DB row + VPS disk blob) only when zero records across
 * resources, project covers, and project gallery photos still reference it.
 */
export async function cleanupMediaAssetIfUnused(
  mediaAssetId: string | null | undefined,
  deps: MediaCleanupDependencies,
  actorId?: string
): Promise<boolean> {
  if (!mediaAssetId) {
    return false;
  }

  const [resourceRefs, coverRefs, galleryRefs] = await Promise.all([
    deps.resourceRepo.countByMediaAssetId(mediaAssetId),
    deps.projectRepo.countByCoverMediaId(mediaAssetId),
    deps.projectPhotoRepo.countByMediaAssetId(mediaAssetId),
  ]);

  const totalRefs = resourceRefs + coverRefs + galleryRefs;
  if (totalRefs > 0) {
    return false;
  }

  try {
    await deps.mediaService.deleteAsset(mediaAssetId, actorId);
    logger.info(
      { event: 'OrphanMediaAssetCleaned', mediaAssetId, actorId },
      'Cleaned up unreferenced media asset'
    );
    return true;
  } catch (error) {
    if (error instanceof NotFoundError) {
      return false;
    }
    throw error;
  }
}
