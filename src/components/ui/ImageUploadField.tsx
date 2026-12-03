'use client';

import React, { useId, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';

interface UploadResponse {
  asset: {
    id: string;
    url: string;
    originalFilename: string;
    altText: string;
  };
}

export interface ImageUploadFieldProps {
  label?: string;
  valueUrl: string;
  altText?: string;
  onChange: (uploaded: { mediaId?: string; url: string; alt?: string }) => void;
  onClear?: () => void;
  onUploadingChange?: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}

export function ImageUploadField({
  label = 'Upload Photo',
  valueUrl,
  altText = '',
  onChange,
  onClear,
  onUploadingChange,
  onSessionExpired,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);
    onUploadingChange?.(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (altText.trim()) {
        formData.append('altText', altText.trim());
      }

      const result = await apiRequest<UploadResponse>('/api/media', {
        method: 'POST',
        formData,
      });

      onChange({
        mediaId: result.asset.id,
        url: result.asset.url,
        alt: altText.trim() || result.asset.originalFilename.replace(/\.[^.]+$/, ''),
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onSessionExpired?.();
      }
      setError(err instanceof Error ? err.message : 'Upload failed. Please try another photo.');
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      event.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-xs font-bold text-ink">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={inputId}
          className={`btn-secondary min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
            uploading ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <span>{uploading ? 'Uploading photo…' : valueUrl ? 'Replace Photo' : 'Choose Photo'}</span>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="sr-only"
            disabled={uploading}
          />
        </label>

        {valueUrl ? (
          <div className="flex items-center gap-2.5 bg-canvas border border-neutralTone/25 rounded-2xl p-1.5 pr-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={valueUrl}
              alt={altText || 'Uploaded preview'}
              className="w-11 h-11 rounded-xl object-cover bg-surface shrink-0"
            />
            <span className="text-xs text-muted max-w-[140px] truncate">Photo ready</span>
            {onClear ? (
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setError(null);
                  onClear();
                }}
                className="min-h-[34px] px-2.5 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition disabled:opacity-50"
              >
                Remove
              </button>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-muted">JPG, PNG, or WebP (max 10 MB)</span>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-tertiary-dark">
          {error}
        </p>
      ) : null}
    </div>
  );
}
