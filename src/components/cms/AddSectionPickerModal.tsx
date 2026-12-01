'use client';

import React from 'react';
import type { SectionBlockType } from '@/modules/page-cms';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { BLOCK_TYPE_OPTIONS } from './block-defaults';
import { getToneStyles } from './tone-styles';

export interface AddSectionPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (blockType: SectionBlockType) => void;
}

export function AddSectionPickerModal({
  open,
  onClose,
  onSelect,
}: AddSectionPickerModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Choose a Section Type"
      subtitle="Pick the layout that best fits what you want to add. You can edit or move it anytime."
      badge="Add Section"
      maxWidthClass="sm:max-w-2xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {BLOCK_TYPE_OPTIONS.map((option) => {
          const tone = getToneStyles(option.tone);
          return (
            <button
              key={option.type}
              type="button"
              onClick={() => onSelect(option.type)}
              className={`text-left rounded-2xl p-4 sm:p-5 border ${tone.border} bg-canvas hover:bg-surfaceLight hover:shadow-sm transition flex flex-col gap-2 min-h-[112px]`}
            >
              <span
                className={`inline-block self-start px-2.5 py-0.5 rounded-full text-[11px] font-bold ${tone.badgeBg} ${tone.badgeText}`}
              >
                {option.badge}
              </span>
              <span className="font-headline font-bold text-base text-ink">{option.label}</span>
              <span className="text-xs text-muted leading-relaxed">{option.description}</span>
            </button>
          );
        })}
      </div>
    </ModalDialog>
  );
}
