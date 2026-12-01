'use client';

import React, { useId, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import { formatFileSize } from '@/lib/formatters';

interface UploadResponse {
  asset: {
    id: string;
    url: string;
    originalFilename: string;
    sizeBytes: number;
  };
}

export interface DocumentUploadFieldProps {
  label?: string;
  currentFilename?: string | null;
  currentSizeBytes?: number | null;
  onChange: (uploaded: { mediaId: string; filename: string; sizeBytes: number }) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}

export function DocumentUploadField({
  label = 'Upload Document (PDF or DOCX)',
  currentFilename,
  currentSizeBytes,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: DocumentUploadFieldProps) {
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

      const result = await apiRequest<UploadResponse>('/api/media', {
        method: 'POST',
        formData,
      });

      onChange({
        mediaId: result.asset.id,
        filename: result.asset.originalFilename,
        sizeBytes: result.asset.sizeBytes,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        onSessionExpired?.();
      }
      setError(err instanceof Error ? err.message : 'Upload failed. Please upload a valid PDF or DOCX.');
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
          <span>{uploading ? 'Uploading document…' : currentFilename ? 'Replace File' : 'Choose PDF / DOCX'}</span>
          <input
            id={inputId}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="sr-only"
            disabled={uploading}
          />
        </label>

        {currentFilename ? (
          <div className="inline-flex items-center gap-2 bg-canvas border border-neutralTone/25 rounded-2xl px-3.5 py-2 text-xs text-ink">
            <span className="font-semibold truncate max-w-[200px]">{currentFilename}</span>
            {currentSizeBytes ? (
              <span className="text-muted">({formatFileSize(currentSizeBytes)})</span>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-muted">PDF or DOCX (max 20 MB)</span>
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
