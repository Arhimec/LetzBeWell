'use client';

import React, { useState } from 'react';
import {
  FONT_OPTIONS,
  FONT_SIZE_OPTIONS,
  TYPOGRAPHY_COLOR_SWATCHES,
  getFontCssStack,
  getSectionFontScale,
  hasSectionTypographyOverrides,
  type FontId,
  type FontSizeToken,
  type SectionTypography,
} from '@/modules/page-cms/domain/typography';

export interface TypographyControlsProps {
  value?: SectionTypography;
  onChange: (next: SectionTypography | undefined) => void;
}

function SectionColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink">{label}</span>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[11px] font-semibold text-tertiary-dark hover:underline"
          >
            Inherit ({value})
          </button>
        ) : (
          <span className="text-[11px] text-muted">Inherited from site</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {TYPOGRAPHY_COLOR_SWATCHES.map((swatch) => {
          const active = value?.toUpperCase() === swatch.hex.toUpperCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => onChange(swatch.hex)}
              title={`${swatch.label} (${swatch.hex})`}
              aria-label={`Set ${label} to ${swatch.label}`}
              className={`w-7 h-7 rounded-full border-2 transition ${
                active
                  ? 'border-primary-dark scale-110 ring-2 ring-primary/50'
                  : 'border-neutralTone/35 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          );
        })}
        <label className="inline-flex items-center gap-1 px-2 min-h-[30px] rounded-full bg-surfaceLight border border-neutralTone/30 text-[11px] font-semibold text-ink cursor-pointer">
          <span>Custom</span>
          <input
            type="color"
            value={value ?? '#26221C'}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`Pick custom ${label}`}
            className="w-4 h-4 border-0 bg-transparent p-0 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}

export function TypographyControls({ value, onChange }: TypographyControlsProps) {
  const hasCustom = hasSectionTypographyOverrides(value);
  const [expanded, setExpanded] = useState(hasCustom);

  const updateField = <K extends keyof SectionTypography>(
    key: K,
    nextVal: SectionTypography[K] | undefined
  ) => {
    const merged: SectionTypography = { ...(value ?? {}) };
    if (nextVal) {
      merged[key] = nextVal;
    } else {
      delete merged[key];
    }
    onChange(hasSectionTypographyOverrides(merged) ? merged : undefined);
  };

  return (
    <div className="rounded-2xl bg-canvas border border-neutralTone/25 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-surface/60 transition"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold text-ink">Font, Size &amp; Color (Optional)</span>
          {hasCustom ? (
            <span className="px-2 py-0.5 rounded-full bg-primary-light text-primary-dark text-[10px] font-bold">
              Customized
            </span>
          ) : (
            <span className="text-[11px] text-muted hidden sm:inline">Inherits site theme</span>
          )}
        </span>
        <span className="text-xs font-semibold text-secondary-dark shrink-0">
          {expanded ? 'Hide' : 'Customize'}
        </span>
      </button>

      {expanded ? (
        <div className="p-4 pt-3 border-t border-neutralTone/20 space-y-4">
          {/* Miniature live preview */}
          <div className="rounded-xl bg-surfaceLight border border-neutralTone/20 p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
              Section Style Preview
            </span>
            <div
              className="font-bold leading-snug"
              style={{
                fontFamily: value?.headingFont
                  ? getFontCssStack(value.headingFont)
                  : 'var(--font-display)',
                color: value?.headingColor ?? 'var(--lbw-heading-color, var(--color-ink))',
                fontSize: `${1.15 * getSectionFontScale(value?.headingSize ?? 'md')}rem`,
              }}
            >
              Sample Section Heading
            </div>
            <p
              className="leading-relaxed"
              style={{
                fontFamily: value?.bodyFont
                  ? getFontCssStack(value.bodyFont)
                  : 'var(--font-sans)',
                color: value?.textColor ?? 'var(--color-muted)',
                fontSize: `${0.85 * getSectionFontScale(value?.bodySize ?? 'md')}rem`,
              }}
            >
              Sample paragraph text showing how this section looks live.
            </p>
          </div>

          {/* Fonts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">Heading Font</label>
              <select
                value={value?.headingFont ?? ''}
                onChange={(e) =>
                  updateField(
                    'headingFont',
                    e.target.value ? (e.target.value as FontId) : undefined
                  )
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs text-ink"
              >
                <option value="">Inherit site heading font</option>
                {FONT_OPTIONS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1">Body Font</label>
              <select
                value={value?.bodyFont ?? ''}
                onChange={(e) =>
                  updateField('bodyFont', e.target.value ? (e.target.value as FontId) : undefined)
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs text-ink"
              >
                <option value="">Inherit site body font</option>
                {FONT_OPTIONS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sizes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-ink mb-1">Heading Size</label>
              <select
                value={value?.headingSize ?? ''}
                onChange={(e) =>
                  updateField(
                    'headingSize',
                    e.target.value ? (e.target.value as FontSizeToken) : undefined
                  )
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs text-ink"
              >
                <option value="">Default size</option>
                {FONT_SIZE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1">Body Text Size</label>
              <select
                value={value?.bodySize ?? ''}
                onChange={(e) =>
                  updateField(
                    'bodySize',
                    e.target.value ? (e.target.value as FontSizeToken) : undefined
                  )
                }
                className="w-full min-h-[40px] px-3 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs text-ink"
              >
                <option value="">Default size</option>
                {FONT_SIZE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Colors */}
          <div className="space-y-3">
            <SectionColorRow
              label="Heading Color"
              value={value?.headingColor}
              onChange={(hex) => updateField('headingColor', hex)}
            />
            <SectionColorRow
              label="Body Text Color"
              value={value?.textColor}
              onChange={(hex) => updateField('textColor', hex)}
            />
          </div>

          {hasCustom ? (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-xs font-semibold text-tertiary-dark hover:underline"
              >
                Reset Section Font &amp; Color
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
