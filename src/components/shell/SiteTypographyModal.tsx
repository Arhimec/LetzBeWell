'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import {
  DEFAULT_SITE_TYPOGRAPHY,
  FONT_OPTIONS,
  FONT_SIZE_OPTIONS,
  TYPOGRAPHY_COLOR_SWATCHES,
  getFontCssStack,
  getSiteFontScale,
  type FontId,
  type FontSizeToken,
  type SiteTypographySettings,
} from '@/modules/page-cms/domain/typography';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from './EditorAuthProvider';

function ColorPickerRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink">{label}</span>
        <span className="text-[11px] font-mono text-muted">{value.toUpperCase()}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TYPOGRAPHY_COLOR_SWATCHES.map((swatch) => {
          const active = value.toUpperCase() === swatch.hex.toUpperCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => onChange(swatch.hex)}
              title={`${swatch.label} (${swatch.hex})`}
              aria-label={`Set ${label} to ${swatch.label}`}
              className={`w-8 h-8 rounded-full border-2 transition ${
                active
                  ? 'border-primary-dark scale-110 ring-2 ring-primary/50'
                  : 'border-neutralTone/35 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          );
        })}
        <label className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] rounded-full bg-surfaceLight border border-neutralTone/30 text-xs font-semibold text-ink cursor-pointer">
          <span>Custom</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`Pick custom ${label}`}
            className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}

export function SiteTypographyModal() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    isAuthenticated,
    siteTypography,
    typographyModalOpen,
    closeTypographyModal,
    applySiteTypography,
    handleSessionExpired,
  } = useEditorAuth();

  const [draft, setDraft] = useState<SiteTypographySettings>(siteTypography);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typographyModalOpen) {
      setDraft({ ...siteTypography });
      setError(null);
    }
  }, [typographyModalOpen, siteTypography]);

  if (!isAuthenticated) {
    return null;
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ typography: SiteTypographySettings }>(
        '/api/site-settings/typography',
        {
          method: 'PUT',
          body: draft,
        }
      );
      applySiteTypography(res.typography);
      showToast('Site-wide fonts and colors updated live.');
      closeTypographyModal();
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        closeTypographyModal();
        handleSessionExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Could not save site typography.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ typography: SiteTypographySettings }>(
        '/api/site-settings/typography',
        { method: 'DELETE' }
      );
      setDraft(res.typography);
      applySiteTypography(res.typography);
      showToast('Restored default LetzBeWell brand typography.', 'info');
      closeTypographyModal();
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        closeTypographyModal();
        handleSessionExpired();
      } else {
        setError(err instanceof Error ? err.message : 'Could not reset typography settings.');
      }
    } finally {
      setBusy(false);
    }
  };

  const previewScale = getSiteFontScale(draft.baseSize);

  return (
    <ModalDialog
      open={typographyModalOpen}
      onClose={busy ? () => undefined : closeTypographyModal}
      title="Site Fonts & Colors"
      subtitle="Customize typography across the entire LetzBeWell website. Individual page sections can also override these styles."
      badge="Site Appearance"
      maxWidthClass="sm:max-w-2xl"
      dismissOnBackdrop={false}
    >
      <form onSubmit={handleSave} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
          >
            {error}
          </div>
        ) : null}

        {/* Live Preview */}
        <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 sm:p-5 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
            Live Preview
          </span>
          <div
            className="font-bold leading-tight"
            style={{
              fontFamily: getFontCssStack(draft.headingFont),
              color: draft.headingColor,
              fontSize: `${1.55 * previewScale}rem`,
            }}
          >
            Cultivating emotional resilience across Luxembourg
          </div>
          <p
            className="leading-relaxed"
            style={{
              fontFamily: getFontCssStack(draft.bodyFont),
              color: draft.bodyColor,
              fontSize: `${0.95 * previewScale}rem`,
            }}
          >
            Warm workshops and practical tools for children, parents, educators, and workplaces.
          </p>
          <p
            className="leading-relaxed"
            style={{
              fontFamily: getFontCssStack(draft.bodyFont),
              color: draft.mutedColor,
              fontSize: `${0.85 * previewScale}rem`,
            }}
          >
            Secondary caption and supporting copy appearance.
          </p>
        </div>

        {/* Font Families */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-ink mb-1">Heading Font</label>
            <select
              value={draft.headingFont}
              onChange={(e) => setDraft({ ...draft, headingFont: e.target.value as FontId })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
            >
              {FONT_OPTIONS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label} — {font.category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-ink mb-1">Body Font</label>
            <select
              value={draft.bodyFont}
              onChange={(e) => setDraft({ ...draft, bodyFont: e.target.value as FontId })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
            >
              {FONT_OPTIONS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label} — {font.category}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Base Size Scale */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-ink">Base Text Size</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {FONT_SIZE_OPTIONS.map((opt) => {
              const active = draft.baseSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, baseSize: opt.id as FontSizeToken })}
                  className={`min-h-[42px] px-3 rounded-2xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-canvas text-ink border-neutralTone/30 hover:bg-surface'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Colors */}
        <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-4">
          <ColorPickerRow
            label="Heading Color"
            value={draft.headingColor}
            onChange={(headingColor) => setDraft({ ...draft, headingColor })}
          />
          <ColorPickerRow
            label="Primary Body Text Color"
            value={draft.bodyColor}
            onChange={(bodyColor) => setDraft({ ...draft, bodyColor })}
          />
          <ColorPickerRow
            label="Secondary / Muted Text Color"
            value={draft.mutedColor}
            onChange={(mutedColor) => setDraft({ ...draft, mutedColor })}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-neutralTone/20">
          <button
            type="button"
            disabled={
              busy || JSON.stringify(draft) === JSON.stringify(DEFAULT_SITE_TYPOGRAPHY)
            }
            onClick={() => void handleReset()}
            className="btn-outlined min-h-[44px] sm:min-h-[40px] px-4 py-2 text-xs font-semibold"
          >
            Reset to Brand Defaults
          </button>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={closeTypographyModal}
              className="btn-secondary min-h-[44px] sm:min-h-[40px] px-5 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-primary min-h-[44px] sm:min-h-[40px] px-6 py-2 text-sm font-semibold"
            >
              {busy ? 'Saving Live…' : 'Save Live'}
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
