export const EVENT_CATEGORIES = ['Kids', 'Adults', 'Workplace', 'Community'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type EmailDeliveryStatus = 'pending' | 'sent' | 'logged' | 'failed';

export interface EventEntity {
  id: string;
  title: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  location: string;
  language: string;
  priceLabel: string;
  description: string;
  maxCapacity: number;
  seatsReserved: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventDTO extends EventEntity {
  seatsRemaining: number;
  isFull: boolean;
}

export interface EventRegistrationEntity {
  id: string;
  eventId: string;
  fullName: string;
  email: string;
  seatsCount: number;
  emailStatus: EmailDeliveryStatus;
  emailError: string | null;
  createdAt: string;
}

export function toEventDTO(event: EventEntity): EventDTO {
  const seatsRemaining = Math.max(0, event.maxCapacity - event.seatsReserved);
  return {
    ...event,
    seatsRemaining,
    isFull: seatsRemaining === 0,
  };
}
