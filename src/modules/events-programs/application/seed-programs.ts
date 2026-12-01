import type { BeneficiaryGroup } from '../domain/program-entities';
import type { ProgramRepository } from '../domain/program-repositories';
import type { ProgramService } from './program-service';

interface SeedProgramSpec {
  title: string;
  beneficiaryGroup: BeneficiaryGroup;
  summary: string;
  details: string;
  targetAudience: string;
  outcome: string;
  sortOrder: number;
}

const PROTOTYPE_PROGRAMS: SeedProgramSpec[] = [
  // Kids
  {
    title: 'Emotion Explorers (Ages 4–7)',
    beneficiaryGroup: 'kids',
    summary: 'Puppet storytelling, sensory calm jars, and expressive movement in Cycle 1 & crèches.',
    details:
      'Playful weekly or half-day sessions helping young children identify basic feelings, practice calm breathing, and express needs gently with peers.',
    targetAudience: 'Ages 4–7 • Crèches & Cycle 1',
    outcome: 'Delivered in partnership with schools, Maison Relais, and local communes.',
    sortOrder: 0,
  },
  {
    title: 'Resilience Toolkit (Ages 8–11)',
    beneficiaryGroup: 'kids',
    summary: 'Growth mindset, peer empathy, and handling school or language transitions in Cycles 2–4.',
    details:
      'Interactive classroom and after-school ateliers building confidence, friendship boundaries, and healthy coping tools for multilingual transitions.',
    targetAudience: 'Ages 8–11 • Primary Cycles 2–4',
    outcome: 'Equips children with everyday emotional vocabulary and peer conflict skills.',
    sortOrder: 1,
  },
  {
    title: 'Youth Mindful Lab (Ages 12–14)',
    beneficiaryGroup: 'kids',
    summary: 'Stress navigation, healthy digital habits, and self-compassion in early secondary school.',
    details:
      'Peer-centered workshops exploring exam stress, digital balance, sleep hygiene, and authentic self-confidence.',
    targetAudience: 'Ages 12–14 • Early Secondary & Youth Houses',
    outcome: 'Helps young teens build practical stress-recovery routines.',
    sortOrder: 2,
  },
  // Adults & Caregivers
  {
    title: 'Caregiver Recharge Circles',
    beneficiaryGroup: 'adults',
    summary:
      'Facilitated monthly evening groups focusing on parental guilt, burnout prevention, and emotional boundaries.',
    details:
      'Warm, non-judgmental peer circles led by LetzBeWell psychologists to decompress, share realities, and leave with concrete nervous-system tools.',
    targetAudience: 'Parents, Grandparents & Foster Carers',
    outcome: '96% of participants report higher confidence handling challenging moments at home.',
    sortOrder: 0,
  },
  {
    title: 'Educator & Maison Relais Training',
    beneficiaryGroup: 'adults',
    summary:
      'Accredited workshops on trauma-informed classrooms, de-escalation, and staff wellbeing.',
    details:
      'Practical team trainings for teachers and socio-educational staff focusing on co-regulation, group transitions, and preventing educator exhaustion.',
    targetAudience: 'Primary Teachers & Maison Relais Teams',
    outcome: 'Provides shared emotional language across school and after-school teams.',
    sortOrder: 1,
  },
  {
    title: 'Family Communication Clinics',
    beneficiaryGroup: 'adults',
    summary:
      'Practical non-violent communication workshops for navigating sibling rivalry and screen-time agreements.',
    details:
      'Hands-on roleplay and scripts helping families move from daily power struggles toward collaborative routines.',
    targetAudience: 'Parents & Caregivers',
    outcome: 'Reduces household friction with practical, repeatable agreements.',
    sortOrder: 2,
  },
  // Workplaces
  {
    title: 'Working Parents & Caregivers ERG Series',
    beneficiaryGroup: 'workplaces',
    summary:
      'Tailored lunch-and-learns on mental load, energy management, and raising resilient kids.',
    details:
      'Engaging 60-to-90 minute interactive sessions designed for employee resource groups and international teams in Luxembourg.',
    targetAudience: 'Working Parents & Caregivers in Organizations',
    outcome: 'Corporate sponsorships directly fund free workshops for underserved children.',
    sortOrder: 0,
  },
  {
    title: 'Psychological Safety for Team Leads',
    beneficiaryGroup: 'workplaces',
    summary:
      'Equipping managers to recognize early signs of burnout and lead with clarity and empathy.',
    details:
      'Evidence-based leadership lab covering sustainable workload conversations, inclusive communication, and supporting family transitions.',
    targetAudience: 'People Managers & HR Leaders',
    outcome: 'Strengthens retention, trust, and sustainable team performance.',
    sortOrder: 1,
  },
  {
    title: 'Mindful Reset Days',
    beneficiaryGroup: 'workplaces',
    summary:
      'Interactive half-day stress resilience and nervous-system recovery workshops for teams.',
    details:
      'Custom on-site or off-site wellbeing sessions blending neuroscience, breathwork, and team connection exercises.',
    targetAudience: 'Corporate & NGO Teams',
    outcome: 'Practical everyday reset habits teams can apply immediately at work.',
    sortOrder: 2,
  },
  // Community
  {
    title: 'Open Family Wellbeing Saturdays',
    beneficiaryGroup: 'community',
    summary: 'Free weekend pop-up ateliers in parks and cultural venues across Luxembourg.',
    details:
      'Welcoming intergenerational sessions combining creative play for children with relaxed reflection spaces for caregivers.',
    targetAudience: 'Families & Neighbors Across Luxembourg',
    outcome: 'Open to all residents free of financial barriers.',
    sortOrder: 0,
  },
  {
    title: 'Commune Wellbeing Partnerships',
    beneficiaryGroup: 'community',
    summary:
      'Tailored annual calendars co-designed with municipal Commissions des Affaires Sociales.',
    details:
      'Multi-session local programs bringing child workshops, caregiver evenings, and public talks directly into Luxembourg communes.',
    targetAudience: 'Municipalities & Local Associations',
    outcome: 'Reaches families across Luxembourg’s 100+ communes.',
    sortOrder: 1,
  },
  {
    title: 'Volunteer Ambassador Network',
    beneficiaryGroup: 'community',
    summary: 'Training local residents to host neighborhood reading and mindfulness circles.',
    details:
      'Community training track empowering local volunteers with LetzBeWell facilitation toolkits and ongoing peer supervision.',
    targetAudience: 'Local Volunteers & Community Champions',
    outcome: 'Builds lasting neighborhood-level cultures of care.',
    sortOrder: 2,
  },
];

/**
 * Seeds all 12 prototype beneficiary programs only when the programs table is empty.
 */
export async function seedInitialPrograms(
  programRepo: ProgramRepository,
  programService: ProgramService
): Promise<{ seededCount: number }> {
  const existingCount = await programRepo.countAll();
  if (existingCount > 0) {
    return { seededCount: 0 };
  }

  for (const item of PROTOTYPE_PROGRAMS) {
    await programService.createProgram(item);
  }

  return { seededCount: PROTOTYPE_PROGRAMS.length };
}
