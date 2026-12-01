export type MediaKind = 'image' | 'document';

export interface EditorUser {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  createdAt: string;
}

export interface EditorProfile {
  id: string;
  email: string;
  displayName: string;
}

export interface EditorSession {
  id: string;
  editorId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  uploadedBy: string | null;
  createdAt: string;
}

export interface MediaAssetDTO {
  id: string;
  kind: MediaKind;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  url: string;
  downloadUrl: string;
  createdAt: string;
}

export function toEditorProfile(user: EditorUser): EditorProfile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}

export function toMediaAssetDTO(asset: MediaAsset): MediaAssetDTO {
  return {
    id: asset.id,
    kind: asset.kind,
    originalFilename: asset.originalFilename,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    altText: asset.altText,
    url: `/api/media/${asset.id}`,
    downloadUrl: `/api/media/${asset.id}?download=1`,
    createdAt: asset.createdAt,
  };
}
