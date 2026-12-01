import { z } from 'zod';
import { EVENT_CATEGORIES } from '../domain/event-entities';

const isoDateStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Must be a valid ISO date/time string',
  });

export const eventCategoryQuerySchema = z.enum(EVENT_CATEGORIES).optional();

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Event title is required').max(160),
    category: z.enum(EVENT_CATEGORIES),
    startsAt: isoDateStringSchema,
    endsAt: isoDateStringSchema,
    location: z.string().trim().min(1, 'Location is required').max(180),
    language: z.string().trim().min(1).max(60).default('EN'),
    priceLabel: z.string().trim().min(1).max(80).default('Free'),
    description: z.string().trim().max(2000).default(''),
    maxCapacity: z.number().int().min(1, 'Capacity must be at least 1').max(5000),
  })
  .refine((data) => Date.parse(data.endsAt) > Date.parse(data.startsAt), {
    message: 'Event end time must be after start time',
    path: ['endsAt'],
  });

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    startsAt: isoDateStringSchema.optional(),
    endsAt: isoDateStringSchema.optional(),
    location: z.string().trim().min(1).max(180).optional(),
    language: z.string().trim().min(1).max(60).optional(),
    priceLabel: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(2000).optional(),
    maxCapacity: z.number().int().min(1).max(5000).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update an event',
  });

export const guestRsvpSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(254),
  seatsCount: z
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Reserve at least 1 seat')
    .max(10, 'Maximum 10 seats per registration'),
});
