import type Database from 'better-sqlite3';
import { and, asc, desc, eq, gte, lt, sql } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { eventRegistrations, events } from '@/db/schema';
import { ConflictError, NotFoundError } from '@/lib/errors';
import type {
  EmailDeliveryStatus,
  EventCategory,
  EventEntity,
  EventRegistrationEntity,
} from '../domain/event-entities';
import type {
  AtomicReservationInput,
  EventRegistrationRepository,
  EventRepository,
} from '../domain/event-repositories';

export class DrizzleEventRepository implements EventRepository {
  constructor(private readonly db: AppDatabase) {}

  async findAll(category?: EventCategory): Promise<EventEntity[]> {
    if (category) {
      return this.db
        .select()
        .from(events)
        .where(eq(events.category, category))
        .orderBy(asc(events.startsAt))
        .all();
    }
    return this.db.select().from(events).orderBy(asc(events.startsAt)).all();
  }

  async findNextUpcoming(nowIso: string): Promise<EventEntity | null> {
    const upcomingOpen = this.db
      .select()
      .from(events)
      .where(and(gte(events.startsAt, nowIso), lt(events.seatsReserved, events.maxCapacity)))
      .orderBy(asc(events.startsAt))
      .limit(1)
      .get();

    if (upcomingOpen) return upcomingOpen;

    const anyUpcoming = this.db
      .select()
      .from(events)
      .where(gte(events.startsAt, nowIso))
      .orderBy(asc(events.startsAt))
      .limit(1)
      .get();

    return anyUpcoming ?? null;
  }

  async findById(id: string): Promise<EventEntity | null> {
    const row = this.db.select().from(events).where(eq(events.id, id)).get();
    return row ?? null;
  }

  async countAll(): Promise<number> {
    const row = this.db
      .select({ count: sql<number>`count(*)` })
      .from(events)
      .get();
    return Number(row?.count ?? 0);
  }

  async create(event: EventEntity): Promise<EventEntity> {
    this.db.insert(events).values(event).run();
    return event;
  }

  async update(
    id: string,
    patch: Partial<
      Pick<
        EventEntity,
        | 'title'
        | 'category'
        | 'startsAt'
        | 'endsAt'
        | 'location'
        | 'language'
        | 'priceLabel'
        | 'description'
        | 'maxCapacity'
        | 'updatedAt'
      >
    >
  ): Promise<EventEntity | null> {
    const result = this.db.update(events).set(patch).where(eq(events.id, id)).run();
    if (result.changes === 0) return null;
    return this.findById(id);
  }

  async deleteById(id: string): Promise<boolean> {
    const result = this.db.delete(events).where(eq(events.id, id)).run();
    return result.changes > 0;
  }
}

export class DrizzleEventRegistrationRepository implements EventRegistrationRepository {
  constructor(
    private readonly db: AppDatabase,
    private readonly sqlite: Database.Database
  ) {}

  async reserveSeatsAtomic(
    input: AtomicReservationInput
  ): Promise<{ event: EventEntity; registration: EventRegistrationEntity }> {
    const runImmediateTx = this.sqlite.transaction(() => {
      const existing = this.db.select().from(events).where(eq(events.id, input.eventId)).get();
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      const updateResult = this.sqlite
        .prepare(
          `UPDATE events
           SET seats_reserved = seats_reserved + ?, updated_at = ?
           WHERE id = ? AND seats_reserved + ? <= max_capacity`
        )
        .run(input.seatsCount, input.createdAt, input.eventId, input.seatsCount);

      if (updateResult.changes === 0) {
        const remaining = Math.max(0, existing.maxCapacity - existing.seatsReserved);
        throw new ConflictError(
          remaining === 0
            ? 'This event is completely full.'
            : `Only ${remaining} seat(s) remaining for this event.`,
          'EVENT_FULL'
        );
      }

      const registration: EventRegistrationEntity = {
        id: input.registrationId,
        eventId: input.eventId,
        fullName: input.fullName,
        email: input.email,
        seatsCount: input.seatsCount,
        emailStatus: 'pending',
        emailError: null,
        createdAt: input.createdAt,
      };

      this.db.insert(eventRegistrations).values(registration).run();

      const updatedEvent = this.db.select().from(events).where(eq(events.id, input.eventId)).get();
      if (!updatedEvent) {
        throw new NotFoundError('Event not found after reservation');
      }

      return { event: updatedEvent, registration };
    });

    return runImmediateTx.immediate();
  }

  async findByEventId(eventId: string): Promise<EventRegistrationEntity[]> {
    return this.db
      .select()
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, eventId))
      .orderBy(desc(eventRegistrations.createdAt))
      .all();
  }

  async updateEmailStatus(
    registrationId: string,
    status: EmailDeliveryStatus,
    emailError: string | null = null
  ): Promise<void> {
    this.db
      .update(eventRegistrations)
      .set({ emailStatus: status, emailError })
      .where(eq(eventRegistrations.id, registrationId))
      .run();
  }
}
