import type {
  EmailDeliveryStatus,
  EventCategory,
  EventEntity,
  EventRegistrationEntity,
} from './event-entities';

export interface EventRepository {
  findAll(category?: EventCategory): Promise<EventEntity[]>;
  findNextUpcoming(nowIso: string): Promise<EventEntity | null>;
  findById(id: string): Promise<EventEntity | null>;
  countAll(): Promise<number>;
  create(event: EventEntity): Promise<EventEntity>;
  update(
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
  ): Promise<EventEntity | null>;
  deleteById(id: string): Promise<boolean>;
}

export interface AtomicReservationInput {
  registrationId: string;
  eventId: string;
  fullName: string;
  email: string;
  seatsCount: number;
  createdAt: string;
}

export interface EventRegistrationRepository {
  reserveSeatsAtomic(
    input: AtomicReservationInput
  ): Promise<{ event: EventEntity; registration: EventRegistrationEntity }>;
  findByEventId(eventId: string): Promise<EventRegistrationEntity[]>;
  updateEmailStatus(
    registrationId: string,
    status: EmailDeliveryStatus,
    emailError?: string | null
  ): Promise<void>;
}
