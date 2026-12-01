import type {
  ProjectDetailDTO,
  ProjectEntity,
  ProjectPhotoDTO,
  ProjectPhotoEntity,
  ProjectStatus,
  ProjectSummaryDTO,
  ResourceDTO,
  ResourceEntity,
  ResourceType,
} from './entities';

export interface ResourceRepository {
  list(type?: ResourceType): Promise<ResourceDTO[]>;
  findById(id: string): Promise<ResourceDTO | null>;
  countAll(): Promise<number>;
  countByMediaAssetId(mediaAssetId: string): Promise<number>;
  create(record: ResourceEntity): Promise<ResourceDTO>;
  update(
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
  ): Promise<ResourceDTO | null>;
  deleteById(id: string): Promise<boolean>;
}

export interface ProjectRepository {
  list(options?: { status?: ProjectStatus; featured?: boolean }): Promise<ProjectSummaryDTO[]>;
  findById(id: string): Promise<ProjectDetailDTO | null>;
  countAll(): Promise<number>;
  countByCoverMediaId(mediaAssetId: string): Promise<number>;
  create(record: ProjectEntity): Promise<ProjectDetailDTO>;
  update(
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
  ): Promise<ProjectDetailDTO | null>;
  deleteById(id: string): Promise<{ deleted: boolean; orphanedMediaIds: string[] }>;
}

export interface ProjectPhotoRepository {
  listByProjectId(projectId: string): Promise<ProjectPhotoDTO[]>;
  findById(projectId: string, photoId: string): Promise<ProjectPhotoEntity | null>;
  getNextSortOrder(projectId: string): Promise<number>;
  countByMediaAssetId(mediaAssetId: string): Promise<number>;
  create(record: ProjectPhotoEntity): Promise<ProjectPhotoDTO>;
  deleteById(projectId: string, photoId: string): Promise<boolean>;
}
