'use client';

import React, { useEffect, useId, useRef } from 'react';

export interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  maxWidthClass?: string;
  dismissOnBackdrop?: boolean;
  children?: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  badge,
  maxWidthClass = 'sm:max-w-lg',
  dismissOnBackdrop = true,
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.setAttribute('closedby', dismissOnBackdrop ? 'any' : 'closerequest');

    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, dismissOnBackdrop]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native closedby support (Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!dismissOnBackdrop) return;
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!dismissOnBackdrop) return;
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    const supportsNativeClosedBy =
      typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

    if (!supportsNativeClosedBy && dismissOnBackdrop) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsNativeClosedBy && dismissOnBackdrop) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [dismissOnBackdrop]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`lbw-dialog w-full ${maxWidthClass} px-0 sm:px-4`}
    >
      {open ? (
        <div className="bg-surfaceLight rounded-t-3xl sm:rounded-3xl w-full p-5 sm:p-7 pb-safe sm:pb-7 border border-neutralTone/30 shadow-2xl relative max-h-[90dvh] overflow-y-auto text-ink">
          <div
            className="w-10 h-1 bg-neutralTone/40 rounded-full mx-auto sm:hidden mb-3"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="absolute top-4 right-4 sm:top-5 sm:right-5 w-11 h-11 rounded-full bg-surface flex items-center justify-center text-ink hover:bg-neutralTone/25 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
            aria-label="Close dialog"
          >
            <span aria-hidden="true" className="text-base leading-none">
              ✕
            </span>
          </button>

          <div className="space-y-1 pr-12 mb-5">
            {badge ? (
              <span className="inline-block px-3 py-1 rounded-full bg-primary-light text-primary-dark text-xs font-bold mb-1">
                {badge}
              </span>
            ) : null}
            <h1 id={titleId} className="font-headline text-xl sm:text-2xl font-bold text-ink">
              {title}
            </h1>
            {subtitle ? <p className="text-xs sm:text-sm text-muted">{subtitle}</p> : null}
          </div>

          {children}
        </div>
      ) : null}
    </dialog>
  );
}
