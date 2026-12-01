import type { EventRepository } from '../domain/event-repositories';
import type { EventService } from './event-service';

const PROTOTYPE_EVENTS = [
  {
    title: 'Mindful Mornings: Raising Resilient Kids in a Multilingual World',
    category: 'Adults' as const,
    startsAt: '2026-12-12T10:00:00Z',
    endsAt: '2026-12-12T12:00:00Z',
    location: 'Abbaye de Neumünster, Luxembourg City',
    language: 'EN / FR',
    priceLabel: 'Free (Registration required)',
    description:
      'Join our founding educator and child psychologist at Abbaye de Neumünster for an interactive Saturday morning session with parallel creative play for children.',
    maxCapacity: 24,
  },
  {
    title: 'Winter Calm & Creative Emotion Lanterns Atelier',
    category: 'Kids' as const,
    startsAt: '2026-12-19T14:30:00Z',
    endsAt: '2026-12-19T16:30:00Z',
    location: 'Kulturfabrik, Esch-sur-Alzette',
    language: 'LU / FR / EN',
    priceLabel: 'Free',
    description:
      'Playful craft and calming breathing atelier helping children aged 5-11 explore emotional literacy through light and storytelling.',
    maxCapacity: 18,
  },
  {
    title: 'Preventing Caregiver & Mental Load Burnout in Hybrid Teams',
    category: 'Workplace' as const,
    startsAt: '2027-01-15T12:15:00Z',
    endsAt: '2027-01-15T13:30:00Z',
    location: 'Kirchberg Conference Hub & Online',
    language: 'EN',
    priceLabel: 'Free for Partner Orgs',
    description:
      'Practical lunchtime workshop for Luxembourg HR leads and team managers on psychological safety and supporting working parents.',
    maxCapacity: 35,
  },
  {
    title: 'LetzBeWell Open Community Wellbeing Fair',
    category: 'Community' as const,
    startsAt: '2027-01-30T09:30:00Z',
    endsAt: '2027-01-30T13:00:00Z',
    location: 'Cercle Cité, Place d’Armes, Luxembourg',
    language: 'LU / FR / DE / EN',
    priceLabel: 'Free for All Families',
    description:
      'Open community gathering featuring family mindfulness corners, caregiver Q&A circles, and free printable emotion toolkits.',
    maxCapacity: 80,
  },
  {
    title: 'Educators & Maison Relais Evening: Co-Regulation in Action',
    category: 'Adults' as const,
    startsAt: '2027-02-11T18:30:00Z',
    endsAt: '2027-02-11T20:30:00Z',
    location: 'Mierscher Kulturhaus, Mersch',
    language: 'LU / DE / EN',
    priceLabel: 'Free (Certificate provided)',
    description:
      'Hands-on evening training for teachers and Maison Relais educators covering somatic nervous-system resets and classroom co-regulation.',
    maxCapacity: 30,
  },
];

/**
 * Seeds the 5 prototype Luxembourg events only when the events table is empty.
 */
export async function seedInitialEvents(
  eventRepo: EventRepository,
  eventService: EventService
): Promise<{ seededCount: number }> {
  const existingCount = await eventRepo.countAll();
  if (existingCount > 0) {
    return { seededCount: 0 };
  }

  for (const item of PROTOTYPE_EVENTS) {
    await eventService.createEvent(item);
  }

  return { seededCount: PROTOTYPE_EVENTS.length };
}
