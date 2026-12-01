import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, normalizeEmail, toIsoNoMs } from '@/modules/auth-media';
import {
  toEventDTO,
  type EventCategory,
  type EventDTO,
  type EventRegistrationEntity,
} from '../domain/event-entities';
import type { EventRegistrationRepository, EventRepository } from '../domain/event-repositories';
import type { EmailNotificationService } from './email-service';
import { createEventSchema, guestRsvpSchema, updateEventSchema } from './event-schemas';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly registrations: EventRegistrationRepository,
    private readonly emailService: EmailNotificationService
  ) {}

  async listEvents(category?: EventCategory): Promise<EventDTO[]> {
    const items = await this.events.findAll(category);
    return items.map(toEventDTO);
  }

  async getNextSpotlightEvent(nowIso: string = toIsoNoMs(new Date())): Promise<EventDTO | null> {
    const next = await this.events.findNextUpcoming(nowIso);
    return next ? toEventDTO(next) : null;
  }

  async getEventById(id: string): Promise<EventDTO> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Event not found');
    }
    const event = await this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return toEventDTO(event);
  }

  async createEvent(rawInput: unknown, editorId?: string): Promise<EventDTO> {
    const parsed = createEventSchema.parse(rawInput);
    const now = toIsoNoMs(new Date());

    const created = await this.events.create({
      id: crypto.randomUUID(),
      title: parsed.title,
      category: parsed.category,
      startsAt: toIsoNoMs(new Date(parsed.startsAt)),
      endsAt: toIsoNoMs(new Date(parsed.endsAt)),
      location: parsed.location,
      language: parsed.language,
      priceLabel: parsed.priceLabel,
      description: parsed.description,
      maxCapacity: parsed.maxCapacity,
      seatsReserved: 0,
      createdAt: now,
      updatedAt: now,
    });

    logger.info(
      {
        event: 'EventCreated',
        eventId: created.id,
        category: created.category,
        maxCapacity: created.maxCapacity,
        editorId,
      },
      'Event created'
    );

    return toEventDTO(created);
  }

  async updateEvent(id: string, rawInput: unknown, editorId?: string): Promise<EventDTO> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Event not found');
    }
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const parsed = updateEventSchema.parse(rawInput);
    const nextStartsAt = parsed.startsAt ? toIsoNoMs(new Date(parsed.startsAt)) : existing.startsAt;
    const nextEndsAt = parsed.endsAt ? toIsoNoMs(new Date(parsed.endsAt)) : existing.endsAt;

    if (Date.parse(nextEndsAt) <= Date.parse(nextStartsAt)) {
      throw new ValidationError('Event end time must be after start time');
    }

    if (parsed.maxCapacity !== undefined && parsed.maxCapacity < existing.seatsReserved) {
      throw new ValidationError(
        `Capacity cannot be reduced below ${existing.seatsReserved} already reserved seat(s).`
      );
    }

    const updated = await this.events.update(existing.id, {
      ...(parsed.title !== undefined ? { title: parsed.title } : {}),
      ...(parsed.category !== undefined ? { category: parsed.category } : {}),
      startsAt: nextStartsAt,
      endsAt: nextEndsAt,
      ...(parsed.location !== undefined ? { location: parsed.location } : {}),
      ...(parsed.language !== undefined ? { language: parsed.language } : {}),
      ...(parsed.priceLabel !== undefined ? { priceLabel: parsed.priceLabel } : {}),
      ...(parsed.description !== undefined ? { description: parsed.description } : {}),
      ...(parsed.maxCapacity !== undefined ? { maxCapacity: parsed.maxCapacity } : {}),
      updatedAt: toIsoNoMs(new Date()),
    });

    if (!updated) {
      throw new NotFoundError('Event not found');
    }

    logger.info({ event: 'EventUpdated', eventId: updated.id, editorId }, 'Event updated');
    return toEventDTO(updated);
  }

  async deleteEvent(id: string, editorId?: string): Promise<void> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Event not found');
    }
    const deleted = await this.events.deleteById(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
    logger.info({ event: 'EventDeleted', eventId: id, editorId }, 'Event deleted');
  }

  async listRegistrations(
    eventId: string
  ): Promise<{ event: EventDTO; registrations: EventRegistrationEntity[] }> {
    const event = await this.getEventById(eventId);
    const list = await this.registrations.findByEventId(event.id);
    return { event, registrations: list };
  }

  async registerGuest(
    eventId: string,
    rawInput: unknown
  ): Promise<{ event: EventDTO; registration: EventRegistrationEntity }> {
    if (!isValidUuid(eventId)) {
      throw new NotFoundError('Event not found');
    }

    const parsed = guestRsvpSchema.parse(rawInput);
    const email = normalizeEmail(parsed.email);

    // 1. Atomic DB transaction guarantees 0% overbooking
    const { event, registration } = await this.registrations.reserveSeatsAtomic({
      registrationId: crypto.randomUUID(),
      eventId,
      fullName: parsed.fullName,
      email,
      seatsCount: parsed.seatsCount,
      createdAt: toIsoNoMs(new Date()),
    });

    const eventDto = toEventDTO(event);
    logger.info(
      {
        event: 'GuestRegisteredForEvent',
        registrationId: registration.id,
        eventId: event.id,
        seatsCount: registration.seatsCount,
        seatsRemaining: eventDto.seatsRemaining,
      },
      'Guest registered for event'
    );

    // 2. Post-commit non-blocking SMTP confirmation email
    const emailOutcome = await this.emailService.sendEventRsvpConfirmation(event, registration);
    await this.registrations.updateEmailStatus(
      registration.id,
      emailOutcome.status,
      emailOutcome.error
    );

    return {
      event: eventDto,
      registration: {
        ...registration,
        emailStatus: emailOutcome.status,
        emailError: emailOutcome.error,
      },
    };
  }
}
