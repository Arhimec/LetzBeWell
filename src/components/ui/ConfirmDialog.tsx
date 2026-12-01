'use client';

import React from 'react';
import { ModalDialog } from './ModalDialog';

export interface ConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
}

export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete Permanently',
  cancelLabel = 'Cancel',
  busy = false,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={busy ? () => undefined : onCancel}
      title={title}
      badge="Please Confirm"
      maxWidthClass="sm:max-w-md"
      dismissOnBackdrop={false}
    >
      <div className="space-y-5">
        <p className="text-sm text-muted leading-relaxed">{description}</p>
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={onCancel}
            className="btn-secondary min-h-[46px] sm:min-h-[42px] px-5 py-2.5 text-sm font-semibold"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="btn-danger min-h-[46px] sm:min-h-[42px] px-5 py-2.5 text-sm font-semibold"
          >
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
