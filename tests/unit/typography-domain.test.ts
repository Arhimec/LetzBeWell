import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SITE_TYPOGRAPHY,
  FONT_OPTIONS,
  buildSectionTypographyCssVars,
  buildSiteTypographyCssVars,
  getFontCssStack,
  hasSectionTypographyOverrides,
  sectionTypographySchema,
  siteTypographySchema,
} from '@/modules/page-cms/domain/typography';
import { validateAndSanitizeBlockContent } from '@/modules/page-cms';

describe('Typography Domain, Validation & CSS Variable Builders', () => {
  it('provides 8 curated self-hosted fonts and builds global CSS variables cleanly', () => {
    expect(FONT_OPTIONS).toHaveLength(8);
    expect(getFontCssStack('lora')).toContain('Lora Variable');
    expect(getFontCssStack('playfair-display')).toContain('Playfair Display Variable');

    const parsed = siteTypographySchema.parse({
      headingFont: 'playfair-display',
      bodyFont: 'nunito',
      baseSize: 'lg',
      headingColor: '#114233',
      bodyColor: '#26221c',
      mutedColor: '#4b3602',
    });
    expect(parsed.bodyColor).toBe('#26221C');
    expect(parsed.mutedColor).toBe('#4B3602');

    const vars = buildSiteTypographyCssVars(parsed);
    expect(vars['--font-display']).toContain('Playfair Display Variable');
    expect(vars['--font-sans']).toContain('Nunito Variable');
    expect(vars['--lbw-font-scale']).toBe('1.08');
    expect(vars['--lbw-heading-color']).toBe('#114233');
    expect(vars['--color-ink']).toBe('#26221C');
    expect(vars['--color-muted']).toBe('#4B3602');
  });

  it('normalizes empty section overrides to undefined and builds scoped CSS vars when set', () => {
    const empty = sectionTypographySchema.parse({
      headingFont: '',
      bodyFont: '',
      headingSize: '',
      bodySize: '',
      headingColor: '',
      textColor: '',
    });
    expect(empty).toBeUndefined();
    expect(hasSectionTypographyOverrides(empty)).toBe(false);
    expect(buildSectionTypographyCssVars(empty)).toBeUndefined();

    const custom = sectionTypographySchema.parse({
      headingFont: 'lora',
      headingSize: 'xl',
      headingColor: '#4b3602',
      textColor: '#114233',
    });
    expect(custom).toEqual({
      headingFont: 'lora',
      headingSize: 'xl',
      headingColor: '#4B3602',
      textColor: '#114233',
    });
    expect(hasSectionTypographyOverrides(custom)).toBe(true);

    const secVars = buildSectionTypographyCssVars(custom);
    expect(secVars).toEqual({
      '--sec-heading-font': getFontCssStack('lora'),
      '--sec-heading-scale': '1.24',
      '--sec-heading-color': '#4B3602',
      '--sec-text-color': '#114233',
    });
  });

  it('rejects unknown fonts, invalid sizes, and CSS-injection color payloads', () => {
    expect(() =>
      siteTypographySchema.parse({
        ...DEFAULT_SITE_TYPOGRAPHY,
        headingFont: 'comic-sans',
      })
    ).toThrow();

    expect(() =>
      siteTypographySchema.parse({
        ...DEFAULT_SITE_TYPOGRAPHY,
        headingColor: '#26221C; background:url(javascript:alert(1))',
      })
    ).toThrow();

    expect(() =>
      siteTypographySchema.parse({
        ...DEFAULT_SITE_TYPOGRAPHY,
        bodyColor: 'rgb(0,0,0)',
      })
    ).toThrow();

    expect(() =>
      validateAndSanitizeBlockContent('rich_text', {
        heading: 'Injected',
        bodyHtml: '<p>Hello</p>',
        tone: 'neutral',
        typography: {
          headingColor: 'expression(alert(1))',
        },
      })
    ).toThrow();
  });
});
