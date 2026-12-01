import type { SectionBlockType } from '../domain/entities';
import type { PageRepository } from '../domain/repositories';
import type { PageCmsService } from './page-service';
import type { SectionCmsService } from './section-service';

interface SeedSectionSpec {
  blockType: SectionBlockType;
  content: Record<string, unknown>;
}

interface SeedPageSpec {
  slug: string;
  title: string;
  description: string;
  isSystemPage: boolean;
  showInNav: boolean;
  navOrder: number;
  sections: SeedSectionSpec[];
}

const INITIAL_PAGES: SeedPageSpec[] = [
  {
    slug: 'home',
    title: 'Home',
    description: 'Cultivating emotional resilience and everyday wellbeing across Luxembourg.',
    isSystemPage: true,
    showInNav: true,
    navOrder: 0,
    sections: [
      {
        blockType: 'hero',
        content: {
          badge: 'Nonprofit Wellbeing Education • Luxembourg',
          headline: 'Cultivating emotional resilience & everyday wellbeing across Luxembourg.',
          subheadline:
            'LetzBeWell empowers children, parents & caregivers, and modern workplaces with practical, science-backed mental health and social-emotional education.',
          showBrandEmblem: true,
          locationBadge: 'Active across all 12 Cantons in Luxembourg',
          ctaButtons: [
            { label: 'Explore Our Projects →', href: '/projects', variant: 'primary' },
            { label: 'Shop Programs', href: '/programs', variant: 'secondary' },
            { label: 'Upcoming Events', href: '/events', variant: 'outlined' },
          ],
          stats: [
            { value: '1,450+', label: 'Kids Reached', accent: 'amber' },
            { value: '380+', label: 'Caregivers', accent: 'mint' },
            { value: '24', label: 'Workplaces', accent: 'coral' },
          ],
        },
      },
      {
        blockType: 'feature_cards',
        content: {
          eyebrow: 'Our Ecosystem Approach',
          heading: 'Wellbeing at every stage of life',
          columns: 3,
          cards: [
            {
              title: 'Kids & Youth',
              description:
                'Playful emotional literacy, mindfulness, and peer empathy ateliers in Maison Relais, primary schools, and local youth centers across Luxembourg.',
              badge: 'Ages 4–14',
              accent: 'amber',
              linkLabel: 'Explore Kids Programs →',
              linkHref: '/programs?group=kids',
            },
            {
              title: 'Adults Caring for Kids',
              description:
                'Evidence-based circles and practical toolkits for parents, foster families, teachers, and educators to prevent caregiver burnout and nurture secure attachment.',
              badge: 'Parents & Educators',
              accent: 'mint',
              linkLabel: 'Explore Caregiver Programs →',
              linkHref: '/programs?group=adults',
            },
            {
              title: 'Human-First Workplaces',
              description:
                'Psychological safety workshops, working-parent balance programs, and stress resilience training tailored to Luxembourg’s multicultural teams.',
              badge: 'Organizations',
              accent: 'coral',
              linkLabel: 'Explore Workplace Programs →',
              linkHref: '/programs?group=workplaces',
            },
          ],
        },
      },
    ],
  },
  {
    slug: 'about',
    title: 'About',
    description: 'Mission, vision, and core values of LetzBeWell a.s.b.l. in Luxembourg.',
    isSystemPage: false,
    showInNav: true,
    navOrder: 1,
    sections: [
      {
        blockType: 'rich_text',
        content: {
          eyebrow: 'About LetzBeWell',
          heading: 'Bridging emotional education and everyday community life in Luxembourg.',
          bodyHtml:
            '<p>Founded as a registered nonprofit association (<em>a.s.b.l.</em>) in Luxembourg, LetzBeWell was born from a simple observation: children thrive emotionally when the adults surrounding them—at home, in schools, and at work—have the tools, language, and support to thrive themselves.</p><p>Our emblem unites <strong>growth &amp; care</strong>, <strong>childhood warmth</strong>, and <strong>radiant optimism</strong>.</p>',
          tone: 'neutral',
        },
      },
      {
        blockType: 'feature_cards',
        content: {
          eyebrow: 'Purpose',
          heading: 'Mission & Vision',
          columns: 2,
          cards: [
            {
              title: 'Our Mission',
              description:
                'To democratize preventive mental health and social-emotional learning across Luxembourg by delivering accessible, evidence-informed workshops, educational resources, and supportive communities for children, caregivers, and workplaces.',
              badge: 'M',
              accent: 'amber',
            },
            {
              title: 'Our Vision',
              description:
                'A connected, compassionate Luxembourg where emotional literacy is valued as highly as academic or professional achievement—and where no child, parent, educator, or employee feels isolated in navigating stress and growth.',
              badge: 'V',
              accent: 'mint',
            },
          ],
        },
      },
      {
        blockType: 'feature_cards',
        content: {
          eyebrow: 'What Guides Us',
          heading: 'Our Four Core Values',
          columns: 4,
          cards: [
            {
              title: 'Warmth & Optimism',
              description:
                'We approach mental wellbeing with hope, curiosity, and practical joy rather than clinical stigma.',
              badge: '01',
              accent: 'amber',
            },
            {
              title: 'Multilingual Inclusion',
              description:
                'Reflecting Luxembourg’s rich diversity, our programs welcome families and teams from every background.',
              badge: '02',
              accent: 'mint',
            },
            {
              title: 'Evidence-Grounded',
              description:
                'Every curriculum is co-designed with developmental psychologists, certified educators, and occupational health specialists.',
              badge: '03',
              accent: 'coral',
            },
            {
              title: 'Systemic Care',
              description:
                'Supporting a child means supporting their parents, teachers, and the workplaces that shape family life.',
              badge: '04',
              accent: 'neutral',
            },
          ],
        },
      },
    ],
  },
  {
    slug: 'team',
    title: 'Team',
    description: 'Meet LetzBeWell’s founder and multidisciplinary network of facilitators.',
    isSystemPage: false,
    showInNav: true,
    navOrder: 2,
    sections: [
      {
        blockType: 'team_grid',
        content: {
          eyebrow: 'People Behind LetzBeWell',
          heading: 'Founding Vision & Collaborators',
          intro:
            'Meet our founder and the multidisciplinary network of Luxembourg-based educators, psychologists, and facilitators bringing our mission to life.',
          members: [
            {
              name: 'Claire Meyers-Schmit',
              initials: 'CM',
              role: 'Founding Member & President • Educational Psychologist',
              bio: 'After twelve years working alongside primary schools, Maison Relais teams, and international families in Luxembourg, Claire founded LetzBeWell to close the gap between child emotional development and adult workplace wellbeing.',
              languages: 'LU • FR • DE • EN',
              tags: ['Social-Emotional Learning', 'Caregiver Resilience', 'Multilingual Education'],
              accent: 'amber',
              featured: true,
            },
            {
              name: 'Dr. Lucas Muller',
              initials: 'LM',
              role: 'Child & Adolescent Psychologist',
              bio: 'Specializes in emotion regulation and anxiety prevention for children aged 5–12. Co-leads school atelier modules in Esch-sur-Alzette and Dudelange.',
              accent: 'mint',
            },
            {
              name: 'Sofia Ribeiro',
              initials: 'SR',
              role: 'Workplace Wellbeing Lead',
              bio: 'Organizational consultant helping Kirchberg and Cloche d’Or teams build psychological safety and sustainable support for working parents.',
              accent: 'coral',
            },
            {
              name: 'Tom Kieffer',
              initials: 'TK',
              role: 'Educator & Movement Facilitator',
              bio: 'Former Maison Relais coordinator integrating somatic play, outdoor mindfulness, and cooperative games into youth programs.',
              accent: 'amber',
            },
            {
              name: 'Amélie Nilles',
              initials: 'AN',
              role: 'Parenting Coach & Mediator',
              bio: 'Facilitates non-violent communication (NVC) workshops and peer-support circles for parents and foster caregivers across northern Luxembourg.',
              accent: 'mint',
            },
            {
              name: 'David Pereira',
              initials: 'DP',
              role: 'Community & Grants Coordinator',
              bio: 'Connects communes, local charities, and corporate sponsors so families regardless of income can access LetzBeWell workshops free of charge.',
              accent: 'coral',
            },
            {
              name: 'Hanna Lindqvist',
              initials: 'HL',
              role: 'Research & Content Editor',
              bio: 'Translates developmental science into accessible guides, illustrated kids’ activity sheets, and caregiver newsletters.',
              accent: 'amber',
            },
          ],
        },
      },
    ],
  },
];

/**
 * Idempotently seeds core prototype pages (home, about, team) only if missing,
 * ensuring live Editor edits are never overwritten.
 */
export async function seedInitialPages(
  pageRepo: PageRepository,
  pageService: PageCmsService,
  sectionService: SectionCmsService
): Promise<{ seededSlugs: string[] }> {
  const seededSlugs: string[] = [];

  for (const spec of INITIAL_PAGES) {
    const existing = await pageRepo.findBySlug(spec.slug);
    if (existing) continue;

    const created = await pageService.createPage(
      {
        title: spec.title,
        slug: spec.slug,
        description: spec.description,
        showInNav: spec.showInNav,
        navOrder: spec.navOrder,
      },
      { isSystemPage: spec.isSystemPage }
    );

    for (const sec of spec.sections) {
      await sectionService.addSection(created.id, {
        blockType: sec.blockType,
        content: sec.content,
      });
    }

    seededSlugs.push(spec.slug);
  }

  return { seededSlugs };
}
