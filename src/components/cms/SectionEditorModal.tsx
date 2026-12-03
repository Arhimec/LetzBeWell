'use client';

import React, { useEffect, useState } from 'react';
import type {
  AccentTone,
  BlockContent,
  CtaBannerBlockContent,
  FeatureCardsBlockContent,
  HeroBlockContent,
  ImageGalleryBlockContent,
  RichTextBlockContent,
  SectionBlockType,
  TeamGridBlockContent,
} from '@/modules/page-cms';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { deriveInitials, getBlockTypeLabel } from './block-defaults';
import { TypographyControls } from './TypographyControls';

export interface SectionEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  blockType: SectionBlockType;
  initialContent: BlockContent;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (content: BlockContent) => Promise<void>;
  onSessionExpired?: () => void;
}

const TONE_OPTIONS: Array<{ value: AccentTone; label: string }> = [
  { value: 'neutral', label: 'Warm Cream (Neutral)' },
  { value: 'amber', label: 'Radiant Amber' },
  { value: 'mint', label: 'Fresh Mint' },
  { value: 'coral', label: 'Warm Coral' },
];

export function SectionEditorModal({
  open,
  mode,
  blockType,
  initialContent,
  saving,
  error,
  onClose,
  onSave,
  onSessionExpired,
}: SectionEditorModalProps) {
  const [draft, setDraft] = useState<BlockContent>(initialContent);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(structuredClone(initialContent));
      setLocalError(null);
      setUploadingCount(0);
    }
  }, [open, initialContent]);

  const handleUploadingChange = (uploading: boolean) => {
    setUploadingCount((prev) => Math.max(0, prev + (uploading ? 1 : -1)));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);

    if (blockType === 'image_gallery') {
      const gallery = draft as ImageGalleryBlockContent;
      const validImages = gallery.images.filter((img) => img.url.trim().length > 0);
      if (validImages.length === 0) {
        setLocalError('Please upload at least one photo before saving this gallery.');
        return;
      }
      const normalizedImages = validImages.map((img, i) => ({
        ...img,
        alt: img.alt.trim() || img.caption?.trim() || `Gallery photo ${i + 1}`,
      }));
      await onSave({ ...gallery, images: normalizedImages });
      return;
    }

    await onSave(draft);
  };

  const label = getBlockTypeLabel(blockType);
  const activeError = localError ?? error;

  return (
    <ModalDialog
      open={open}
      onClose={saving ? () => undefined : onClose}
      title={mode === 'create' ? `Add ${label}` : `Edit ${label}`}
      subtitle="Changes are published live on the website as soon as you click Save Live."
      badge={label}
      maxWidthClass="sm:max-w-2xl"
      dismissOnBackdrop={false}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {activeError ? (
          <div
            role="alert"
            className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
          >
            {activeError}
          </div>
        ) : null}

        {blockType === 'hero' ? (
          <HeroFormFields
            value={draft as HeroBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        {blockType === 'rich_text' ? (
          <RichTextFormFields
            value={draft as RichTextBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        {blockType === 'feature_cards' ? (
          <FeatureCardsFormFields
            value={draft as FeatureCardsBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        {blockType === 'image_gallery' ? (
          <ImageGalleryFormFields
            value={draft as ImageGalleryBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        {blockType === 'cta_banner' ? (
          <CtaBannerFormFields
            value={draft as CtaBannerBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        {blockType === 'team_grid' ? (
          <TeamGridFormFields
            value={draft as TeamGridBlockContent}
            onChange={(next) => setDraft(next)}
            onUploadingChange={handleUploadingChange}
            onSessionExpired={onSessionExpired}
          />
        ) : null}

        <TypographyControls
          value={draft.typography}
          onChange={(typography) => setDraft({ ...draft, typography })}
        />

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-neutralTone/20">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn-secondary min-h-[46px] sm:min-h-[42px] px-5 py-2.5 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploadingCount > 0}
            className="btn-primary min-h-[46px] sm:min-h-[42px] px-6 py-2.5 text-sm font-semibold"
          >
            {uploadingCount > 0
              ? 'Uploading Photo…'
              : saving
                ? 'Saving Live…'
                : 'Save Live'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

function HeroFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: HeroBlockContent;
  onChange: (next: HeroBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-ink mb-1">Small Top Badge</label>
        <input
          type="text"
          value={value.badge ?? ''}
          onChange={(e) => onChange({ ...value, badge: e.target.value })}
          placeholder="e.g. Nonprofit Wellbeing Education • Luxembourg"
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Main Headline *</label>
        <input
          type="text"
          required
          value={value.headline}
          onChange={(e) => onChange({ ...value, headline: e.target.value })}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Supporting Description *</label>
        <textarea
          rows={3}
          required
          value={value.subheadline}
          onChange={(e) => onChange({ ...value, subheadline: e.target.value })}
          className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-3">
        <ImageUploadField
          label="Custom Hero Photo (Optional — replaces logo lockup when uploaded)"
          valueUrl={value.imageUrl ?? ''}
          altText={value.imageAlt ?? value.headline}
          onUploadingChange={onUploadingChange}
          onSessionExpired={onSessionExpired}
          onChange={(uploaded) =>
            onChange({
              ...value,
              imageUrl: uploaded.url,
              imageMediaId: uploaded.mediaId,
              imageAlt: value.imageAlt || uploaded.alt || value.headline,
            })
          }
          onClear={() =>
            onChange({
              ...value,
              imageUrl: undefined,
              imageMediaId: undefined,
              imageAlt: undefined,
            })
          }
        />
        {value.imageUrl ? (
          <input
            type="text"
            value={value.imageAlt ?? ''}
            onChange={(e) => onChange({ ...value, imageAlt: e.target.value })}
            placeholder="Hero image description (for accessibility)"
            className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
          />
        ) : null}
      </div>

      <label className="flex items-center gap-3 cursor-pointer min-h-[38px]">
        <input
          type="checkbox"
          checked={value.showBrandEmblem}
          onChange={(e) => onChange({ ...value, showBrandEmblem: e.target.checked })}
          className="w-4 h-4 accent-[#4B3602]"
        />
        <span className="text-sm font-medium text-ink">
          Show LetzBeWell logo card on the right (when no custom photo is set)
        </span>
      </label>

      {value.showBrandEmblem || value.imageUrl ? (
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Location Pill Text</label>
          <input
            type="text"
            value={value.locationBadge ?? ''}
            onChange={(e) => onChange({ ...value, locationBadge: e.target.value })}
            placeholder="e.g. Active across all 12 Cantons in Luxembourg"
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
      ) : null}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink">Action Buttons (up to 3)</span>
          {value.ctaButtons.length < 3 ? (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  ctaButtons: [
                    ...value.ctaButtons,
                    { label: 'Learn More', href: '/about', variant: 'secondary' },
                  ],
                })
              }
              className="text-xs font-semibold text-secondary-dark hover:underline"
            >
              + Add Button
            </button>
          ) : null}
        </div>
        {value.ctaButtons.map((btn, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-canvas border border-neutralTone/25"
          >
            <input
              type="text"
              value={btn.label}
              onChange={(e) => {
                const next = [...value.ctaButtons];
                next[idx] = { ...btn, label: e.target.value };
                onChange({ ...value, ctaButtons: next });
              }}
              placeholder="Button label"
              className="sm:col-span-4 min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />
            <input
              type="text"
              value={btn.href}
              onChange={(e) => {
                const next = [...value.ctaButtons];
                next[idx] = { ...btn, href: e.target.value };
                onChange({ ...value, ctaButtons: next });
              }}
              placeholder="/events or https://..."
              className="sm:col-span-4 min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />
            <select
              value={btn.variant}
              onChange={(e) => {
                const next = [...value.ctaButtons];
                next[idx] = {
                  ...btn,
                  variant: e.target.value as 'primary' | 'secondary' | 'outlined',
                };
                onChange({ ...value, ctaButtons: next });
              }}
              aria-label="Button style"
              className="sm:col-span-3 min-h-[40px] px-2.5 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            >
              <option value="primary">Dark Accent</option>
              <option value="secondary">Soft Warm</option>
              <option value="outlined">Outlined</option>
            </select>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  ctaButtons: value.ctaButtons.filter((_, i) => i !== idx),
                })
              }
              className="sm:col-span-1 min-h-[40px] rounded-xl text-xs font-bold text-tertiary-dark hover:bg-tertiary-light"
              aria-label="Remove button"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RichTextFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: RichTextBlockContent;
  onChange: (next: RichTextBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Small Eyebrow Label</label>
          <input
            type="text"
            value={value.eyebrow ?? ''}
            onChange={(e) => onChange({ ...value, eyebrow: e.target.value })}
            placeholder="e.g. About LetzBeWell"
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Background Style</label>
          <select
            value={value.tone}
            onChange={(e) => onChange({ ...value, tone: e.target.value as AccentTone })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          >
            {TONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Section Heading *</label>
        <input
          type="text"
          required
          value={value.heading}
          onChange={(e) => onChange({ ...value, heading: e.target.value })}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <RichTextEditor
        label="Text Body *"
        value={value.bodyHtml}
        onChange={(html) => onChange({ ...value, bodyHtml: html })}
      />

      <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-3">
        <ImageUploadField
          label="Section Photo (Optional)"
          valueUrl={value.imageUrl ?? ''}
          altText={value.imageAlt ?? value.heading}
          onUploadingChange={onUploadingChange}
          onSessionExpired={onSessionExpired}
          onChange={(uploaded) =>
            onChange({
              ...value,
              imageUrl: uploaded.url,
              imageMediaId: uploaded.mediaId,
              imageAlt: value.imageAlt || uploaded.alt || value.heading,
            })
          }
          onClear={() =>
            onChange({
              ...value,
              imageUrl: undefined,
              imageMediaId: undefined,
              imageAlt: undefined,
              imageCaption: undefined,
            })
          }
        />
        {value.imageUrl ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={value.imageAlt ?? ''}
              onChange={(e) => onChange({ ...value, imageAlt: e.target.value })}
              placeholder="Photo description (for accessibility)"
              className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />
            <input
              type="text"
              value={value.imageCaption ?? ''}
              onChange={(e) => onChange({ ...value, imageCaption: e.target.value })}
              placeholder="Caption below photo (optional)"
              className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FeatureCardsFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: FeatureCardsBlockContent;
  onChange: (next: FeatureCardsBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Eyebrow Label</label>
          <input
            type="text"
            value={value.eyebrow ?? ''}
            onChange={(e) => onChange({ ...value, eyebrow: e.target.value })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Cards Per Row</label>
          <select
            value={value.columns}
            onChange={(e) =>
              onChange({ ...value, columns: Number(e.target.value) as 2 | 3 | 4 })
            }
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          >
            <option value={2}>2 Columns</option>
            <option value={3}>3 Columns</option>
            <option value={4}>4 Columns</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Section Heading *</label>
        <input
          type="text"
          required
          value={value.heading}
          onChange={(e) => onChange({ ...value, heading: e.target.value })}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink">Cards ({value.cards.length})</span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                cards: [
                  ...value.cards,
                  {
                    title: 'New Card',
                    description: 'Card description.',
                    badge: '',
                    accent: 'amber',
                  },
                ],
              })
            }
            className="text-xs font-semibold text-secondary-dark hover:underline"
          >
            + Add Card
          </button>
        </div>

        {value.cards.map((card, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-canvas border border-neutralTone/25 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted">Card {idx + 1}</span>
              {value.cards.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      cards: value.cards.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs font-semibold text-tertiary-dark hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={card.title}
                onChange={(e) => {
                  const next = [...value.cards];
                  next[idx] = { ...card, title: e.target.value };
                  onChange({ ...value, cards: next });
                }}
                placeholder="Card title"
                className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <select
                value={card.accent}
                onChange={(e) => {
                  const next = [...value.cards];
                  next[idx] = { ...card, accent: e.target.value as AccentTone };
                  onChange({ ...value, cards: next });
                }}
                aria-label="Card color accent"
                className="min-h-[40px] px-2.5 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              required
              value={card.description}
              onChange={(e) => {
                const next = [...value.cards];
                next[idx] = { ...card, description: e.target.value };
                onChange({ ...value, cards: next });
              }}
              placeholder="Card description"
              className="w-full px-3 py-2 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={card.badge ?? ''}
                onChange={(e) => {
                  const next = [...value.cards];
                  next[idx] = { ...card, badge: e.target.value };
                  onChange({ ...value, cards: next });
                }}
                placeholder="Badge (optional)"
                className="min-h-[38px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <input
                type="text"
                value={card.linkLabel ?? ''}
                onChange={(e) => {
                  const next = [...value.cards];
                  next[idx] = { ...card, linkLabel: e.target.value };
                  onChange({ ...value, cards: next });
                }}
                placeholder="Link text (optional)"
                className="min-h-[38px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <input
                type="text"
                value={card.linkHref ?? ''}
                onChange={(e) => {
                  const next = [...value.cards];
                  next[idx] = { ...card, linkHref: e.target.value };
                  onChange({ ...value, cards: next });
                }}
                placeholder="Link URL (e.g. /programs)"
                className="min-h-[38px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
            </div>
            <div className="pt-1 border-t border-neutralTone/15 space-y-2">
              <ImageUploadField
                label="Card Photo (Optional)"
                valueUrl={card.imageUrl ?? ''}
                altText={card.imageAlt ?? card.title}
                onUploadingChange={onUploadingChange}
                onSessionExpired={onSessionExpired}
                onChange={(uploaded) => {
                  const next = [...value.cards];
                  next[idx] = {
                    ...card,
                    imageUrl: uploaded.url,
                    imageMediaId: uploaded.mediaId,
                    imageAlt: card.imageAlt || uploaded.alt || card.title,
                  };
                  onChange({ ...value, cards: next });
                }}
                onClear={() => {
                  const next = [...value.cards];
                  next[idx] = {
                    ...card,
                    imageUrl: undefined,
                    imageMediaId: undefined,
                    imageAlt: undefined,
                  };
                  onChange({ ...value, cards: next });
                }}
              />
              {card.imageUrl ? (
                <input
                  type="text"
                  value={card.imageAlt ?? ''}
                  onChange={(e) => {
                    const next = [...value.cards];
                    next[idx] = { ...card, imageAlt: e.target.value };
                    onChange({ ...value, cards: next });
                  }}
                  placeholder="Card photo description (for accessibility)"
                  className="w-full min-h-[38px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImageGalleryFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: ImageGalleryBlockContent;
  onChange: (next: ImageGalleryBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-ink mb-1">Gallery Heading</label>
        <input
          type="text"
          value={value.heading ?? ''}
          onChange={(e) => onChange({ ...value, heading: e.target.value })}
          placeholder="e.g. Moments from our workshops"
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Gallery Intro (Optional)</label>
        <input
          type="text"
          value={value.caption ?? ''}
          onChange={(e) => onChange({ ...value, caption: e.target.value })}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink">Photos ({value.images.length})</span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                images: [...value.images, { url: '', alt: '', caption: '' }],
              })
            }
            className="text-xs font-semibold text-secondary-dark hover:underline"
          >
            + Add Another Photo
          </button>
        </div>

        {value.images.map((image, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted">Photo {idx + 1}</span>
              {value.images.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      images: value.images.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs font-semibold text-tertiary-dark hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>

            <ImageUploadField
              label="Photo File *"
              valueUrl={image.url}
              altText={image.alt}
              onUploadingChange={onUploadingChange}
              onSessionExpired={onSessionExpired}
              onChange={(uploaded) => {
                const next = [...value.images];
                next[idx] = {
                  ...image,
                  mediaId: uploaded.mediaId,
                  url: uploaded.url,
                  alt: image.alt || uploaded.alt || '',
                };
                onChange({ ...value, images: next });
              }}
              onClear={() => {
                const next = [...value.images];
                next[idx] = {
                  ...image,
                  mediaId: undefined,
                  url: '',
                };
                onChange({ ...value, images: next });
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={image.alt}
                onChange={(e) => {
                  const next = [...value.images];
                  next[idx] = { ...image, alt: e.target.value };
                  onChange({ ...value, images: next });
                }}
                placeholder="Photo description (for accessibility)"
                className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <input
                type="text"
                value={image.caption ?? ''}
                onChange={(e) => {
                  const next = [...value.images];
                  next[idx] = { ...image, caption: e.target.value };
                  onChange({ ...value, images: next });
                }}
                placeholder="Caption below photo (optional)"
                className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CtaBannerFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: CtaBannerBlockContent;
  onChange: (next: CtaBannerBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Small Badge</label>
          <input
            type="text"
            value={value.badge ?? ''}
            onChange={(e) => onChange({ ...value, badge: e.target.value })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Background Style</label>
          <select
            value={value.tone}
            onChange={(e) => onChange({ ...value, tone: e.target.value as AccentTone })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          >
            {TONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Heading *</label>
        <input
          type="text"
          required
          value={value.heading}
          onChange={(e) => onChange({ ...value, heading: e.target.value })}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Message *</label>
        <textarea
          rows={3}
          required
          value={value.body}
          onChange={(e) => onChange({ ...value, body: e.target.value })}
          className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Button Label *</label>
          <input
            type="text"
            required
            value={value.primaryCta.label}
            onChange={(e) =>
              onChange({
                ...value,
                primaryCta: { ...value.primaryCta, label: e.target.value },
              })
            }
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Button Destination *</label>
          <input
            type="text"
            required
            value={value.primaryCta.href}
            onChange={(e) =>
              onChange({
                ...value,
                primaryCta: { ...value.primaryCta, href: e.target.value },
              })
            }
            placeholder="/contact or https://..."
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-3">
        <ImageUploadField
          label="Banner Accent Photo (Optional)"
          valueUrl={value.imageUrl ?? ''}
          altText={value.imageAlt ?? value.heading}
          onUploadingChange={onUploadingChange}
          onSessionExpired={onSessionExpired}
          onChange={(uploaded) =>
            onChange({
              ...value,
              imageUrl: uploaded.url,
              imageMediaId: uploaded.mediaId,
              imageAlt: value.imageAlt || uploaded.alt || value.heading,
            })
          }
          onClear={() =>
            onChange({
              ...value,
              imageUrl: undefined,
              imageMediaId: undefined,
              imageAlt: undefined,
            })
          }
        />
        {value.imageUrl ? (
          <input
            type="text"
            value={value.imageAlt ?? ''}
            onChange={(e) => onChange({ ...value, imageAlt: e.target.value })}
            placeholder="Banner photo description (for accessibility)"
            className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
          />
        ) : null}
      </div>
    </div>
  );
}

function TeamGridFormFields({
  value,
  onChange,
  onUploadingChange,
  onSessionExpired,
}: {
  value: TeamGridBlockContent;
  onChange: (next: TeamGridBlockContent) => void;
  onUploadingChange: (uploading: boolean) => void;
  onSessionExpired?: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Eyebrow Label</label>
          <input
            type="text"
            value={value.eyebrow ?? ''}
            onChange={(e) => onChange({ ...value, eyebrow: e.target.value })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1">Section Heading *</label>
          <input
            type="text"
            required
            value={value.heading}
            onChange={(e) => onChange({ ...value, heading: e.target.value })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1">Introduction</label>
        <textarea
          rows={2}
          value={value.intro ?? ''}
          onChange={(e) => onChange({ ...value, intro: e.target.value })}
          className="w-full px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-ink">Team Members ({value.members.length})</span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                members: [
                  ...value.members,
                  {
                    name: 'New Collaborator',
                    initials: 'NC',
                    role: 'Facilitator',
                    bio: 'Short bio.',
                    accent: 'mint',
                    featured: false,
                  },
                ],
              })
            }
            className="text-xs font-semibold text-secondary-dark hover:underline"
          >
            + Add Person
          </button>
        </div>

        {value.members.map((member, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-canvas border border-neutralTone/25 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted">Person {idx + 1}</span>
              {value.members.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      members: value.members.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs font-semibold text-tertiary-dark hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                required
                value={member.name}
                onChange={(e) => {
                  const name = e.target.value;
                  const next = [...value.members];
                  next[idx] = { ...member, name, initials: deriveInitials(name) };
                  onChange({ ...value, members: next });
                }}
                placeholder="Full Name"
                className="sm:col-span-6 min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <input
                type="text"
                required
                maxLength={4}
                value={member.initials}
                onChange={(e) => {
                  const next = [...value.members];
                  next[idx] = { ...member, initials: e.target.value.toUpperCase() };
                  onChange({ ...value, members: next });
                }}
                placeholder="Initials"
                className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <select
                value={member.accent}
                onChange={(e) => {
                  const next = [...value.members];
                  next[idx] = { ...member, accent: e.target.value as AccentTone };
                  onChange({ ...value, members: next });
                }}
                aria-label="Avatar accent"
                className="sm:col-span-4 min-h-[40px] px-2.5 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={member.role}
                onChange={(e) => {
                  const next = [...value.members];
                  next[idx] = { ...member, role: e.target.value };
                  onChange({ ...value, members: next });
                }}
                placeholder="Role / Title"
                className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
              <input
                type="text"
                value={member.languages ?? ''}
                onChange={(e) => {
                  const next = [...value.members];
                  next[idx] = { ...member, languages: e.target.value };
                  onChange({ ...value, members: next });
                }}
                placeholder="Languages (e.g. LU • FR • EN)"
                className="min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
              />
            </div>

            <textarea
              rows={2}
              required
              value={member.bio}
              onChange={(e) => {
                const next = [...value.members];
                next[idx] = { ...member, bio: e.target.value };
                onChange({ ...value, members: next });
              }}
              placeholder="Short bio"
              className="w-full px-3 py-2 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs"
            />

            <div className="pt-1 border-t border-neutralTone/15">
              <ImageUploadField
                label="Profile Photo (Optional — falls back to initials when empty)"
                valueUrl={member.photoUrl ?? ''}
                altText={member.name}
                onUploadingChange={onUploadingChange}
                onSessionExpired={onSessionExpired}
                onChange={(uploaded) => {
                  const next = [...value.members];
                  next[idx] = {
                    ...member,
                    photoUrl: uploaded.url,
                    photoMediaId: uploaded.mediaId,
                  };
                  onChange({ ...value, members: next });
                }}
                onClear={() => {
                  const next = [...value.members];
                  next[idx] = {
                    ...member,
                    photoUrl: undefined,
                    photoMediaId: undefined,
                  };
                  onChange({ ...value, members: next });
                }}
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink">
              <input
                type="checkbox"
                checked={Boolean(member.featured)}
                onChange={(e) => {
                  const next = [...value.members];
                  next[idx] = { ...member, featured: e.target.checked };
                  onChange({ ...value, members: next });
                }}
                className="w-4 h-4 accent-[#4B3602]"
              />
              <span>Highlight as featured spotlight card</span>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
