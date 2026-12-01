import type {
  AccentTone,
  BlockContent,
  SectionBlockType,
} from '@/modules/page-cms';

export interface BlockTypeOption {
  type: SectionBlockType;
  label: string;
  description: string;
  badge: string;
  tone: AccentTone;
}

export const BLOCK_TYPE_OPTIONS: BlockTypeOption[] = [
  {
    type: 'hero',
    label: 'Hero Banner',
    description: 'Large welcoming headline, subtitle, action buttons, and optional LetzBeWell emblem.',
    badge: 'Top Banner',
    tone: 'amber',
  },
  {
    type: 'rich_text',
    label: 'Text Section',
    description: 'Formatted paragraphs, headings, bullet lists, and links with an easy toolbar.',
    badge: 'Story & Info',
    tone: 'neutral',
  },
  {
    type: 'feature_cards',
    label: 'Feature Cards',
    description: '2, 3, or 4 side-by-side highlight cards for pillars, values, or key offerings.',
    badge: 'Highlights',
    tone: 'mint',
  },
  {
    type: 'image_gallery',
    label: 'Photo Gallery',
    description: 'Upload and showcase one or more photos with captions and alt text.',
    badge: 'Photos',
    tone: 'coral',
  },
  {
    type: 'cta_banner',
    label: 'Call-to-Action',
    description: 'Warm spotlight strip inviting visitors to register, contact you, or explore more.',
    badge: 'Action Strip',
    tone: 'amber',
  },
  {
    type: 'team_grid',
    label: 'Team Grid',
    description: 'Introduce founders, educators, psychologists, and volunteers with bios and initials.',
    badge: 'People',
    tone: 'mint',
  },
];

export function getBlockTypeLabel(type: SectionBlockType): string {
  return BLOCK_TYPE_OPTIONS.find((opt) => opt.type === type)?.label ?? type;
}

export function createDefaultBlockContent(type: SectionBlockType): BlockContent {
  switch (type) {
    case 'hero':
      return {
        badge: 'LetzBeWell • Luxembourg',
        headline: 'Welcome to our new page',
        subheadline:
          'Share your message clearly with children, parents, educators, and workplaces across Luxembourg.',
        showBrandEmblem: false,
        locationBadge: '',
        ctaButtons: [{ label: 'Get in Touch', href: '/contact', variant: 'primary' }],
        stats: [],
      };
    case 'rich_text':
      return {
        eyebrow: 'Overview',
        heading: 'Add your section heading here',
        bodyHtml:
          '<p>Write your story or helpful guidance here. Use the buttons above to add bold text, headings, lists, or links.</p>',
        tone: 'neutral',
      };
    case 'feature_cards':
      return {
        eyebrow: 'Highlights',
        heading: 'How we support our community',
        subtitle: '',
        columns: 3,
        cards: [
          {
            title: 'First Highlight',
            description: 'Briefly describe this pillar, value, or initiative.',
            badge: '01',
            accent: 'amber',
          },
          {
            title: 'Second Highlight',
            description: 'Briefly describe this pillar, value, or initiative.',
            badge: '02',
            accent: 'mint',
          },
          {
            title: 'Third Highlight',
            description: 'Briefly describe this pillar, value, or initiative.',
            badge: '03',
            accent: 'coral',
          },
        ],
      };
    case 'image_gallery':
      return {
        heading: 'Moments from our workshops',
        caption: '',
        images: [{ url: '', alt: '', caption: '' }],
      };
    case 'cta_banner':
      return {
        badge: 'Join Us',
        heading: 'Ready to collaborate with LetzBeWell?',
        body: 'Reach out to bring social-emotional learning workshops to your school, commune, or workplace.',
        primaryCta: { label: 'Contact Our Team →', href: '/contact' },
        tone: 'amber',
      };
    case 'team_grid':
      return {
        eyebrow: 'Our People',
        heading: 'Meet the facilitators',
        intro: 'Dedicated educators and specialists supporting families across Luxembourg.',
        members: [
          {
            name: 'New Team Member',
            initials: 'NT',
            role: 'Facilitator',
            bio: 'Short introduction about their background and role at LetzBeWell.',
            languages: 'EN • FR',
            accent: 'mint',
            featured: false,
          },
        ],
      };
  }
}

export function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !/^(dr|prof|mr|ms|mrs)\.?$/i.test(p));
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first) return 'LB';
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}
