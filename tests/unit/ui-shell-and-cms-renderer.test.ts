import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BrandHeaderLogo, BrandHeroLockup } from '@/components/brand/LetzBeWellLogo';
import {
  BLOCK_TYPE_OPTIONS,
  createDefaultBlockContent,
  deriveInitials,
  getBlockTypeLabel,
} from '@/components/cms/block-defaults';
import { SectionRenderer } from '@/components/cms/SectionRenderer';
import { buildSiteNavItems, isNavItemActive } from '@/components/shell/navigation';
import { ModalDialog } from '@/components/ui/ModalDialog';
import {
  validateAndSanitizeBlockContent,
  type ImageGalleryBlockContent,
  type PageSection,
} from '@/modules/page-cms';

describe('UI Shell, Design System & CMS Renderer Components', () => {
  it('groups Team under About and Projects/Programs/Events under What We Do with active-state tracking', () => {
    const items = buildSiteNavItems([
      { id: '1', slug: 'home', title: 'Home', navOrder: 0 },
      { id: '2', slug: 'about', title: 'About', navOrder: 1 },
      { id: '3', slug: 'team', title: 'Team', navOrder: 2 },
      { id: '4', slug: 'volunteer', title: 'Volunteer', navOrder: 3 },
    ]);

    expect(items.map((i) => i.key)).toEqual([
      'home',
      'about',
      'what-we-do',
      'resources',
      'chat',
      'contact',
      'volunteer',
    ]);

    const aboutItem = items.find((i) => i.key === 'about');
    expect(aboutItem?.children?.map((c) => ({ href: c.href, label: c.label }))).toEqual([
      { href: '/about', label: 'About Us' },
      { href: '/team', label: 'Our Team' },
    ]);

    const whatWeDoItem = items.find((i) => i.key === 'what-we-do');
    expect(whatWeDoItem?.children?.map((c) => ({ href: c.href, label: c.label }))).toEqual([
      { href: '/projects', label: 'Projects' },
      { href: '/programs', label: 'Programs' },
      { href: '/events', label: 'Events' },
    ]);

    // Active parent highlights across all nested child routes
    expect(isNavItemActive('/about', aboutItem!)).toBe(true);
    expect(isNavItemActive('/team', aboutItem!)).toBe(true);
    expect(isNavItemActive('/projects', aboutItem!)).toBe(false);

    expect(isNavItemActive('/projects', whatWeDoItem!)).toBe(true);
    expect(isNavItemActive('/programs', whatWeDoItem!)).toBe(true);
    expect(isNavItemActive('/events', whatWeDoItem!)).toBe(true);
    expect(isNavItemActive('/resources', whatWeDoItem!)).toBe(false);

    // Custom renamed Team title appears inside About submenu
    const renamedItems = buildSiteNavItems([
      { id: '1', slug: 'home', title: 'Home', navOrder: 0 },
      { id: '2', slug: 'about', title: 'About', navOrder: 1 },
      { id: '3', slug: 'team', title: 'Facilitators', navOrder: 2 },
    ]);
    expect(renamedItems.find((i) => i.key === 'about')?.children?.[1]?.label).toBe('Facilitators');

    // When Team is hidden from nav, About stays a plain direct link with no empty submenu
    const withoutTeam = buildSiteNavItems([
      { id: '1', slug: 'home', title: 'Home', navOrder: 0 },
      { id: '2', slug: 'about', title: 'About', navOrder: 1 },
    ]);
    expect(withoutTeam.find((i) => i.key === 'about')?.children).toBeUndefined();

    // Still includes Home link even if omitted from CMS nav list
    const fallbackItems = buildSiteNavItems([]);
    expect(fallbackItems[0]?.href).toBe('/');
  });

  it('derives accurate team initials including honorifics and fixes Hanna Lindqvist to HL', () => {
    expect(deriveInitials('Hanna Lindqvist')).toBe('HL');
    expect(deriveInitials('Dr. Lucas Muller')).toBe('LM');
    expect(deriveInitials('Claire Meyers-Schmit')).toBe('CM');
    expect(deriveInitials('Sofia')).toBe('SO');
  });

  it('provides valid default block templates for all 6 CMS block types', () => {
    expect(BLOCK_TYPE_OPTIONS).toHaveLength(6);

    for (const option of BLOCK_TYPE_OPTIONS) {
      expect(getBlockTypeLabel(option.type)).toBe(option.label);
      const defaults = createDefaultBlockContent(option.type);
      if (option.type === 'image_gallery') {
        const withPhoto: ImageGalleryBlockContent = {
          ...(defaults as ImageGalleryBlockContent),
          images: [{ url: '/api/media/11111111-1111-4111-8111-111111111111', alt: 'Workshop' }],
        };
        expect(() => validateAndSanitizeBlockContent('image_gallery', withPhoto)).not.toThrow();
      } else {
        expect(() => validateAndSanitizeBlockContent(option.type, defaults)).not.toThrow();
      }
    }
  });

  it('renders official Brand logo lockups and all 6 CMS section blocks with warm design system markup', () => {
    const logoHtml = renderToStaticMarkup(React.createElement(BrandHeaderLogo));
    expect(logoHtml).toContain('/images/letzbewell-logo.png');
    expect(logoHtml).toContain('Lëtz');
    expect(logoHtml).toContain('BeWell');
    expect(logoHtml).toContain('#EBAF06');
    expect(logoHtml).toContain('#14979E');

    const lockupHtml = renderToStaticMarkup(React.createElement(BrandHeroLockup));
    expect(lockupHtml).toContain('/images/letzbewell-logo.png');
    expect(lockupHtml).toContain('EDUCATION &amp; WELL-BEING • LUXEMBOURG');

    const baseMeta = {
      id: 'sec-1',
      pageId: 'page-1',
      sortOrder: 0,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    };

    const heroSection: PageSection = {
      ...baseMeta,
      blockType: 'hero',
      content: {
        badge: 'Nonprofit Wellbeing Education • Luxembourg',
        headline: 'Cultivating emotional resilience',
        subheadline: 'Empowering kids, caregivers, and workplaces.',
        showBrandEmblem: true,
        locationBadge: 'Active across all 12 Cantons',
        ctaButtons: [{ label: 'Upcoming Events', href: '/events', variant: 'primary' }],
        stats: [{ value: '1,450+', label: 'Kids Reached', accent: 'amber' }],
      },
    };
    const heroHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, { section: heroSection })
    );
    expect(heroHtml).toContain('Cultivating emotional resilience');
    expect(heroHtml).toContain('1,450+');
    expect(heroHtml).toContain('/events');

    const richTextHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'rich_text',
          content: {
            eyebrow: 'About',
            heading: 'Our Story',
            bodyHtml: '<p>Built in <strong>Luxembourg</strong>.</p>',
            tone: 'mint',
          },
        },
      })
    );
    expect(richTextHtml).toContain('Our Story');
    expect(richTextHtml).toContain('<strong>Luxembourg</strong>');

    const cardsHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'feature_cards',
          content: {
            heading: 'Core Pillars',
            columns: 3,
            cards: [
              {
                title: 'Kids & Youth',
                description: 'Playful emotional literacy.',
                badge: 'Ages 4-14',
                accent: 'amber',
                linkLabel: 'Explore',
                linkHref: '/programs',
              },
            ],
          },
        },
      })
    );
    expect(cardsHtml).toContain('Kids &amp; Youth');
    expect(cardsHtml).toContain('/programs');

    const galleryHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'image_gallery',
          content: {
            heading: 'Workshop Photos',
            images: [{ url: '/api/media/abc', alt: 'Atelier room', caption: 'Bonnevoie 2026' }],
          },
        },
      })
    );
    expect(galleryHtml).toContain('alt="Atelier room"');
    expect(galleryHtml).toContain('Bonnevoie 2026');

    const ctaHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'cta_banner',
          content: {
            heading: 'Partner With Us',
            body: 'Bring workshops to your school.',
            primaryCta: { label: 'External Info', href: 'https://example.org' },
            tone: 'coral',
          },
        },
      })
    );
    expect(ctaHtml).toContain('rel="noopener noreferrer"');
    expect(ctaHtml).toContain('Partner With Us');

    const teamHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'team_grid',
          content: {
            heading: 'Our Team',
            members: [
              {
                name: 'Hanna Lindqvist',
                initials: 'HL',
                role: 'Research & Content Editor',
                bio: 'Translates science into guides.',
                accent: 'amber',
              },
            ],
          },
        },
      })
    );
    expect(teamHtml).toContain('Hanna Lindqvist');
    expect(teamHtml).toContain('>HL<');
  });

  it('renders custom uploaded images across existing CMS blocks and falls back cleanly when omitted', () => {
    const baseMeta = {
      id: 'sec-img-1',
      pageId: 'page-1',
      sortOrder: 0,
      createdAt: '2026-12-03T18:00:00Z',
      updatedAt: '2026-12-03T18:00:00Z',
    };

    const customHeroHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'hero',
          content: {
            headline: 'Community Wellbeing',
            subheadline: 'With a custom hero photograph.',
            showBrandEmblem: true,
            locationBadge: 'Luxembourg City',
            imageUrl: '/api/media/11111111-1111-4111-8111-111111111111',
            imageAlt: 'Children smiling in workshop',
            ctaButtons: [],
            stats: [],
          },
        },
      })
    );
    expect(customHeroHtml).toContain('/api/media/11111111-1111-4111-8111-111111111111');
    expect(customHeroHtml).toContain('alt="Children smiling in workshop"');
    expect(customHeroHtml).not.toContain('/images/letzbewell-logo.png');

    const richTextImgHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'rich_text',
          content: {
            heading: 'Our Story',
            bodyHtml: '<p>Founded in Luxembourg.</p>',
            tone: 'neutral',
            imageUrl: '/api/media/22222222-2222-4222-8222-222222222222',
            imageAlt: 'Founding team gathering',
            imageCaption: 'Luxembourg 2026',
          },
        },
      })
    );
    expect(richTextImgHtml).toContain('/api/media/22222222-2222-4222-8222-222222222222');
    expect(richTextImgHtml).toContain('Luxembourg 2026');

    const cardImgHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'feature_cards',
          content: {
            heading: 'Pillars',
            columns: 2,
            cards: [
              {
                title: 'Mindful Kids',
                description: 'Playful practices.',
                accent: 'amber',
                imageUrl: '/api/media/33333333-3333-4333-8333-333333333333',
                imageAlt: 'Kids mindfulness circle',
              },
            ],
          },
        },
      })
    );
    expect(cardImgHtml).toContain('/api/media/33333333-3333-4333-8333-333333333333');
    expect(cardImgHtml).toContain('alt="Kids mindfulness circle"');

    const ctaImgHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'cta_banner',
          content: {
            heading: 'Host a Workshop',
            body: 'Reach out to our team.',
            primaryCta: { label: 'Contact', href: '/contact' },
            tone: 'mint',
            imageUrl: '/api/media/44444444-4444-4444-8444-444444444444',
            imageAlt: 'Workshop facilitation',
          },
        },
      })
    );
    expect(ctaImgHtml).toContain('/api/media/44444444-4444-4444-8444-444444444444');
    expect(ctaImgHtml).toContain('alt="Workshop facilitation"');

    const teamPhotoHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'team_grid',
          content: {
            heading: 'Meet Our Team',
            members: [
              {
                name: 'Claire Meyers',
                initials: 'CM',
                role: 'Founder',
                bio: 'Leads programs.',
                accent: 'amber',
                featured: true,
                photoUrl: '/api/media/55555555-5555-4555-8555-555555555555',
              },
              {
                name: 'Lucas Muller',
                initials: 'LM',
                role: 'Facilitator',
                bio: 'Guides circles.',
                accent: 'mint',
                photoUrl: '/api/media/66666666-6666-4666-8666-666666666666',
              },
            ],
          },
        },
      })
    );
    expect(teamPhotoHtml).toContain('/api/media/55555555-5555-4555-8555-555555555555');
    expect(teamPhotoHtml).toContain('/api/media/66666666-6666-4666-8666-666666666666');
    expect(teamPhotoHtml).not.toContain('>CM<');
    expect(teamPhotoHtml).not.toContain('>LM<');
  });

  it('wraps sections with scoped typography CSS variables only when typography overrides are set', () => {
    const baseMeta = {
      id: 'sec-typo-1',
      pageId: 'page-1',
      sortOrder: 0,
      createdAt: '2026-12-03T19:50:00Z',
      updatedAt: '2026-12-03T19:50:00Z',
    };

    const plainHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'cta_banner',
          content: {
            heading: 'Default Styled Banner',
            body: 'Inherits global theme.',
            primaryCta: { label: 'Contact', href: '/contact' },
            tone: 'neutral',
          },
        },
      })
    );
    expect(plainHtml).not.toContain('lbw-section-styled');

    const styledHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, {
        section: {
          ...baseMeta,
          blockType: 'cta_banner',
          content: {
            heading: 'Custom Styled Banner',
            body: 'Uses Lora serif and custom colors.',
            primaryCta: { label: 'Contact', href: '/contact' },
            tone: 'neutral',
            typography: {
              headingFont: 'lora',
              bodyFont: 'nunito',
              headingSize: 'lg',
              bodySize: 'sm',
              headingColor: '#114233',
              textColor: '#4B3602',
            },
          },
        },
      })
    );
    expect(styledHtml).toContain('lbw-section-styled');
    expect(styledHtml).toContain('data-has-heading-font="true"');
    expect(styledHtml).toContain('data-has-body-font="true"');
    expect(styledHtml).toContain('data-has-heading-scale="true"');
    expect(styledHtml).toContain('data-has-body-scale="true"');
    expect(styledHtml).toContain('data-has-heading-color="true"');
    expect(styledHtml).toContain('data-has-text-color="true"');
    expect(styledHtml).toContain('--sec-heading-color:#114233');
    expect(styledHtml).toContain('--sec-text-color:#4B3602');
  });

  it('renders ModalDialog using semantic native <dialog> element with accessible labeling', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        ModalDialog,
        {
          open: true,
          onClose: () => undefined,
          title: 'Delete Section?',
          badge: 'Confirm',
        },
        React.createElement('p', null, 'Are you sure?')
      )
    );

    expect(html).toContain('<dialog');
    expect(html).toContain('aria-labelledby=');
    expect(html).toContain('aria-label="Close dialog"');
    expect(html).toContain('Delete Section?');
    expect(html).not.toContain('role="dialog"');
  });
});
