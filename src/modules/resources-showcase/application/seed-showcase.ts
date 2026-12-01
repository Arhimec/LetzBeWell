import type { ProjectRepository, ResourceRepository } from '../domain/repositories';
import type { ProjectService } from './project-service';
import type { ResourceService } from './resource-service';

const SEED_SYSTEM_ACTOR = 'system-seed';

export async function seedInitialShowcase(
  resourceRepo: ResourceRepository,
  resourceService: ResourceService,
  projectRepo: ProjectRepository,
  projectService: ProjectService
): Promise<{ seededResources: number; seededProjects: number }> {
  let seededResources = 0;
  let seededProjects = 0;

  const existingResources = await resourceRepo.countAll();
  if (existingResources === 0) {
    const initialResources = [
      {
        type: 'article' as const,
        badge: 'Article • 5 min read',
        title: 'Why Co-Regulation Comes Before Self-Regulation in Childhood',
        author: 'Claire Meyers-Schmit',
        publishedAt: '2026-11-14T10:00:00Z',
        summary:
          'Children cannot calm a storm alone until they have borrowed a calm adult nervous system. Here is how small daily rituals build lifelong resilience.',
        articleHtml: [
          '<p>In many households and classrooms across Luxembourg, we often ask overwhelmed children to "calm down" or "use their words" at the exact moment their nervous system is in fight-or-flight mode.</p>',
          '<p>Developmental neuroscience shows that young brains develop self-regulation through repeated experiences of co-regulation—feeling safe alongside a grounded, empathetic adult.</p>',
          '<p>At LetzBeWell, we teach three simple steps: (1) Pause and soften your own shoulders first, (2) Validate the emotion without immediately fixing the behavior, and (3) Offer a concrete sensory anchor such as a slow shared breath or a glass of water.</p>',
          '<p>When parents, teachers, and Maison Relais educators share this common language, children experience consistency across every environment they inhabit.</p>',
        ].join(''),
        tag: 'Child Development',
      },
      {
        type: 'article' as const,
        badge: 'Article • 4 min read',
        title: 'Supporting Expat & Multilingual Families Through Transition Stress',
        author: 'Dr. Lucas Muller',
        publishedAt: '2026-10-28T10:00:00Z',
        summary:
          'Relocating or navigating multiple school languages in Luxembourg brings unique invisible pressures for both children and working parents.',
        articleHtml: [
          '<p>Over half of Luxembourg’s workforce crosses borders or navigates multilingual transitions every single day. For children switching between home languages and Luxembourgish, French, or German at school, cognitive fatigue can easily look like irritability.</p>',
          '<p>Normalizing language fatigue and creating low-pressure emotional check-ins at dinner helps children feel proud of their multilingual identity rather than anxious about perfection.</p>',
          '<p>Workplaces also play a vital role: when employers recognize relocation and caregiving transitions, employee retention and wellbeing rise measurably.</p>',
        ].join(''),
        tag: 'Multilingual Life',
      },
      {
        type: 'link' as const,
        badge: 'External Directory',
        title: 'Luxembourg Youth & Family Helplines (Kanner-Jugendtelefon & OME)',
        publishedAt: '2026-10-15T10:00:00Z',
        summary:
          'Curated directory of free, confidential psychological support services, family mediation centers, and emergency contacts in Luxembourg.',
        externalUrl: 'https://www.kjt.lu',
        tag: 'Support Network',
      },
      {
        type: 'link' as const,
        badge: 'Research Portal',
        title: 'WHO & UNICEF Social-Emotional Learning Evidence Hub',
        publishedAt: '2026-10-10T10:00:00Z',
        summary:
          'International open-access research demonstrating how preventive emotional education improves academic engagement and mental health.',
        externalUrl: 'https://www.unicef.org',
        tag: 'Scientific Evidence',
      },
    ];

    for (const item of initialResources) {
      await resourceService.createResource(item, SEED_SYSTEM_ACTOR);
      seededResources += 1;
    }
  }

  const existingProjects = await projectRepo.countAll();
  if (existingProjects === 0) {
    const initialProjects = [
      {
        title: 'EmotiKids Maison Relais Ateliers',
        status: 'present' as const,
        beneficiary: 'Kids',
        location: 'Luxembourg City & Bonnevoie',
        dateLabel: '2025 – Present',
        summary:
          'Weekly storytelling, breathing games, and emotion-naming ateliers delivered to 18 Maison Relais groups across Luxembourg City in LU, FR, and EN.',
        impact: '620+ children participating weekly across 18 after-school centers.',
        presetTheme: 'amber' as const,
      },
      {
        title: 'Caregiver Recharge Circles',
        status: 'present' as const,
        beneficiary: 'Adults & Caregivers',
        location: 'Esch-sur-Alzette & Mersch',
        dateLabel: '2026 – Present',
        summary:
          'Monthly peer-support and stress-regulation evenings facilitated by psychologists for parents, foster carers, and early-childhood educators.',
        impact: '94% of participating caregivers report lower daily overwhelm after 4 sessions.',
        presetTheme: 'mint' as const,
      },
      {
        title: 'Working Parents & Psychological Safety Lab',
        status: 'present' as const,
        beneficiary: 'Workplaces',
        location: 'Kirchberg & Cloche d’Or',
        dateLabel: '2026 – Present',
        summary:
          'Interactive half-day workshops helping Luxembourg employers reduce burnout and build supportive cultures for dual-career and expat families.',
        impact: 'Partnered with 14 Luxembourg employers reaching 1,100+ employees.',
        presetTheme: 'coral' as const,
      },
      {
        title: 'Summer Nature & Mindfulness Camp 2025',
        status: 'past' as const,
        beneficiary: 'Kids',
        location: 'Mullerthal & Echternach',
        dateLabel: 'July – August 2025',
        summary:
          'Five weeks of forest-based emotional resilience, cooperative play, and screen-free creativity for 180 children aged 6 to 12.',
        impact: '100% scholarship spots reserved for low-income families via commune grants.',
        presetTheme: 'mint' as const,
      },
      {
        title: 'Educator Burnout Prevention Pilot',
        status: 'past' as const,
        beneficiary: 'Adults & Caregivers',
        location: 'Differdange & Dudelange',
        dateLabel: '2024 – 2025',
        summary:
          'A 6-month training series equipping 140 cycle 1–4 teachers and socio-educational staff with somatic nervous-system reset tools.',
        impact: 'Published open-access Teacher Wellbeing Handbook in French & German.',
        presetTheme: 'amber' as const,
      },
      {
        title: 'Digital Balance & Teen Resilience 2027',
        status: 'future' as const,
        beneficiary: 'Community',
        location: 'Nationwide (Lycées & Youth Houses)',
        dateLabel: 'Launching Spring 2027',
        summary:
          'Co-created with Luxembourg teenagers and parents to navigate social media pressure, sleep hygiene, and healthy peer boundaries.',
        impact: 'Currently recruiting 8 pilot Lycées and municipal youth centers.',
        presetTheme: 'coral' as const,
      },
    ];

    for (const project of initialProjects) {
      await projectService.createProject(project, SEED_SYSTEM_ACTOR);
      seededProjects += 1;
    }
  }

  return { seededResources, seededProjects };
}
