import { z } from 'zod';

export const FONT_IDS = [
  'bricolage',
  'dm-sans',
  'plus-jakarta-sans',
  'nunito',
  'inter',
  'lora',
  'merriweather',
  'playfair-display',
] as const;

export type FontId = (typeof FONT_IDS)[number];

export const FONT_SIZE_TOKENS = ['sm', 'md', 'lg', 'xl'] as const;

export type FontSizeToken = (typeof FONT_SIZE_TOKENS)[number];

export interface FontOption {
  id: FontId;
  label: string;
  category: string;
  cssStack: string;
}

export const FONT_OPTIONS: readonly FontOption[] = [
  {
    id: 'bricolage',
    label: 'Bricolage Grotesque',
    category: 'Warm Display Sans (Default Headings)',
    cssStack:
      '"Bricolage Grotesque Variable", "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    category: 'Clean Modern Sans (Default Body)',
    cssStack: '"DM Sans Variable", "DM Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    category: 'Geometric Modern Sans',
    cssStack: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    category: 'Soft Rounded Friendly Sans',
    cssStack: '"Nunito Variable", "Nunito", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'inter',
    label: 'Inter',
    category: 'Crisp Neutral Sans',
    cssStack: '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Warm Editorial Serif',
    cssStack: '"Lora Variable", "Lora", ui-serif, Georgia, serif',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    category: 'Classic Readable Serif',
    cssStack: '"Merriweather Variable", "Merriweather", ui-serif, Georgia, serif',
  },
  {
    id: 'playfair-display',
    label: 'Playfair Display',
    category: 'Elegant Display Serif',
    cssStack: '"Playfair Display Variable", "Playfair Display", ui-serif, Georgia, serif',
  },
] as const;

export interface FontSizeOption {
  id: FontSizeToken;
  label: string;
  siteScale: number;
  sectionScale: number;
}

export const FONT_SIZE_OPTIONS: readonly FontSizeOption[] = [
  { id: 'sm', label: 'Small', siteScale: 0.93, sectionScale: 0.9 },
  { id: 'md', label: 'Normal', siteScale: 1, sectionScale: 1 },
  { id: 'lg', label: 'Large', siteScale: 1.08, sectionScale: 1.12 },
  { id: 'xl', label: 'Extra Large', siteScale: 1.16, sectionScale: 1.24 },
] as const;

export interface ColorSwatch {
  label: string;
  hex: string;
}

export const TYPOGRAPHY_COLOR_SWATCHES: readonly ColorSwatch[] = [
  { label: 'Warm Ink', hex: '#26221C' },
  { label: 'Soft Muted', hex: '#6E6960' },
  { label: 'Deep Amber', hex: '#4B3602' },
  { label: 'Deep Mint', hex: '#114233' },
  { label: 'Deep Coral', hex: '#541E1E' },
  { label: 'Radiant Amber', hex: '#B88600' },
  { label: 'Fresh Mint', hex: '#1E8C6B' },
  { label: 'Crisp White', hex: '#FFFFFF' },
] as const;

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const fontIdSchema = z.enum(FONT_IDS);
export const fontSizeTokenSchema = z.enum(FONT_SIZE_TOKENS);

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, 'Color must be a 6-digit hex value like #26221C')
  .transform((val) => val.toUpperCase());

const optionalHexColorSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === '' ? undefined : val))
  .refine((val) => val === undefined || HEX_COLOR_REGEX.test(val), {
    message: 'Color must be a 6-digit hex value like #26221C',
  })
  .transform((val) => (val ? val.toUpperCase() : undefined));

const optionalFontIdSchema = z
  .union([fontIdSchema, z.literal('')])
  .optional()
  .transform((val) => (val === '' ? undefined : val));

const optionalFontSizeSchema = z
  .union([fontSizeTokenSchema, z.literal('')])
  .optional()
  .transform((val) => (val === '' ? undefined : val));

export interface SiteTypographySettings {
  headingFont: FontId;
  bodyFont: FontId;
  baseSize: FontSizeToken;
  headingColor: string;
  bodyColor: string;
  mutedColor: string;
}

export const DEFAULT_SITE_TYPOGRAPHY: SiteTypographySettings = {
  headingFont: 'bricolage',
  bodyFont: 'dm-sans',
  baseSize: 'md',
  headingColor: '#26221C',
  bodyColor: '#26221C',
  mutedColor: '#6E6960',
};

export const siteTypographySchema = z.object({
  headingFont: fontIdSchema.default(DEFAULT_SITE_TYPOGRAPHY.headingFont),
  bodyFont: fontIdSchema.default(DEFAULT_SITE_TYPOGRAPHY.bodyFont),
  baseSize: fontSizeTokenSchema.default(DEFAULT_SITE_TYPOGRAPHY.baseSize),
  headingColor: hexColorSchema.default(DEFAULT_SITE_TYPOGRAPHY.headingColor),
  bodyColor: hexColorSchema.default(DEFAULT_SITE_TYPOGRAPHY.bodyColor),
  mutedColor: hexColorSchema.default(DEFAULT_SITE_TYPOGRAPHY.mutedColor),
});

export interface SectionTypography {
  headingFont?: FontId;
  bodyFont?: FontId;
  headingSize?: FontSizeToken;
  bodySize?: FontSizeToken;
  headingColor?: string;
  textColor?: string;
}

export const sectionTypographySchema = z
  .object({
    headingFont: optionalFontIdSchema,
    bodyFont: optionalFontIdSchema,
    headingSize: optionalFontSizeSchema,
    bodySize: optionalFontSizeSchema,
    headingColor: optionalHexColorSchema,
    textColor: optionalHexColorSchema,
  })
  .optional()
  .transform((val): SectionTypography | undefined => {
    if (!val) return undefined;
    const cleaned: SectionTypography = {};
    if (val.headingFont) cleaned.headingFont = val.headingFont;
    if (val.bodyFont) cleaned.bodyFont = val.bodyFont;
    if (val.headingSize) cleaned.headingSize = val.headingSize;
    if (val.bodySize) cleaned.bodySize = val.bodySize;
    if (val.headingColor) cleaned.headingColor = val.headingColor;
    if (val.textColor) cleaned.textColor = val.textColor;
    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  });

export function getFontCssStack(fontId: FontId): string {
  const match = FONT_OPTIONS.find((f) => f.id === fontId);
  return (
    match?.cssStack ??
    '"Bricolage Grotesque Variable", "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif'
  );
}

export function getSiteFontScale(size: FontSizeToken): number {
  const match = FONT_SIZE_OPTIONS.find((s) => s.id === size);
  return match ? match.siteScale : 1;
}

export function getSectionFontScale(size: FontSizeToken): number {
  const match = FONT_SIZE_OPTIONS.find((s) => s.id === size);
  return match ? match.sectionScale : 1;
}

export function buildSiteTypographyCssVars(
  settings: SiteTypographySettings
): Record<string, string> {
  return {
    '--font-display': getFontCssStack(settings.headingFont),
    '--font-sans': getFontCssStack(settings.bodyFont),
    '--lbw-font-scale': String(getSiteFontScale(settings.baseSize)),
    '--lbw-heading-color': settings.headingColor,
    '--color-ink': settings.bodyColor,
    '--color-muted': settings.mutedColor,
  };
}

export function buildSectionTypographyCssVars(
  typography?: SectionTypography
): Record<string, string> | undefined {
  if (!typography) return undefined;
  const vars: Record<string, string> = {};
  if (typography.headingFont) {
    vars['--sec-heading-font'] = getFontCssStack(typography.headingFont);
  }
  if (typography.bodyFont) {
    vars['--sec-body-font'] = getFontCssStack(typography.bodyFont);
  }
  if (typography.headingSize) {
    vars['--sec-heading-scale'] = String(getSectionFontScale(typography.headingSize));
  }
  if (typography.bodySize) {
    vars['--sec-body-scale'] = String(getSectionFontScale(typography.bodySize));
  }
  if (typography.headingColor) {
    vars['--sec-heading-color'] = typography.headingColor;
  }
  if (typography.textColor) {
    vars['--sec-text-color'] = typography.textColor;
  }
  return Object.keys(vars).length > 0 ? vars : undefined;
}

export function hasSectionTypographyOverrides(typography?: SectionTypography): boolean {
  return buildSectionTypographyCssVars(typography) !== undefined;
}
