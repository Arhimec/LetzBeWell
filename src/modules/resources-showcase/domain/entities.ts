export const RESOURCE_TYPES = ['article', 'file', 'link', 'picture'] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const PROJECT_STATUSES = ['present', 'past', 'future'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_THEMES = ['amber', 'mint', 'coral'] as const;
export type ProjectTheme = (typeof PROJECT_THEMES)[number];

export interface ResourceEntity {
  id: string;
  type: ResourceType;
  title: string;
  summary: string;
  tag: string;
  badge: string;
  author: string;
  publishedAt: string;
  articleHtml: string | null;
  externalUrl: string | null;
  mediaAssetId: string | null;
  altText: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceMediaMeta {
  id: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
}

export interface ResourceDTO extends ResourceEntity {
  mediaUrl: string | null;
  downloadUrl: string | null;
  fileSizeBytes: number | null;
  originalFilename: string | null;
  mimeType: string | null;
}

export function toResourceDTO(
  entity: ResourceEntity,
  media: ResourceMediaMeta | null
): ResourceDTO {
  if (!entity.mediaAssetId || !media) {
    return {
      ...entity,
      mediaUrl: null,
      downloadUrl: null,
      fileSizeBytes: null,
      originalFilename: null,
      mimeType: null,
    };
  }

  return {
    ...entity,
    altText: entity.altText || media.altText,
    mediaUrl: `/api/media/${media.id}`,
    downloadUrl: `/api/media/${media.id}?download=1`,
    fileSizeBytes: media.sizeBytes,
    originalFilename: media.originalFilename,
    mimeType: media.mimeType,
  };
}

export interface ProjectEntity {
  id: string;
  title: string;
  status: ProjectStatus;
  beneficiary: string;
  location: string;
  dateLabel: string;
  summary: string;
  impact: string;
  presetTheme: ProjectTheme;
  coverMediaId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPhotoEntity {
  id: string;
  projectId: string;
  mediaAssetId: string;
  caption: string;
  sortOrder: number;
  createdAt: string;
}

export interface ProjectPhotoDTO extends ProjectPhotoEntity {
  url: string;
  altText: string;
}

export interface ProjectSummaryDTO extends ProjectEntity {
  coverUrl: string | null;
  photoCount: number;
}

export interface ProjectDetailDTO extends ProjectSummaryDTO {
  photos: ProjectPhotoDTO[];
}

export function toProjectPhotoDTO(
  entity: ProjectPhotoEntity,
  altText = ''
): ProjectPhotoDTO {
  return {
    ...entity,
    url: `/api/media/${entity.mediaAssetId}`,
    altText,
  };
}

export function toProjectSummaryDTO(
  entity: ProjectEntity,
  photoCount: number
): ProjectSummaryDTO {
  return {
    ...entity,
    coverUrl: entity.coverMediaId ? `/api/media/${entity.coverMediaId}` : null,
    photoCount,
  };
}
