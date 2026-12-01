import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    category: text('category', { enum: ['Kids', 'Adults', 'Workplace', 'Community'] }).notNull(),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    location: text('location').notNull(),
    language: text('language').notNull().default('EN'),
    priceLabel: text('price_label').notNull().default('Free'),
    description: text('description').notNull().default(''),
    maxCapacity: integer('max_capacity').notNull(),
    seatsReserved: integer('seats_reserved').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('idx_events_starts_at').on(table.startsAt),
    index('idx_events_category').on(table.category),
  ]
);

export const eventRegistrations = sqliteTable(
  'event_registrations',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    seatsCount: integer('seats_count').notNull(),
    emailStatus: text('email_status', {
      enum: ['pending', 'sent', 'logged', 'failed'],
    })
      .notNull()
      .default('pending'),
    emailError: text('email_error'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_event_registrations_event').on(table.eventId, table.createdAt)]
);

export const programs = sqliteTable(
  'programs',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    beneficiaryGroup: text('beneficiary_group', {
      enum: ['kids', 'adults', 'workplaces', 'community'],
    }).notNull(),
    summary: text('summary').notNull(),
    details: text('details').notNull(),
    targetAudience: text('target_audience').notNull(),
    outcome: text('outcome').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_programs_group_order').on(table.beneficiaryGroup, table.sortOrder)]
);

export const programInquiries = sqliteTable(
  'program_inquiries',
  {
    id: text('id').primaryKey(),
    requesterName: text('requester_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull().default(''),
    organization: text('organization').notNull().default(''),
    groupSize: text('group_size').notNull().default(''),
    message: text('message').notNull(),
    selectedProgramsJson: text('selected_programs_json').notNull(),
    emailStatus: text('email_status', {
      enum: ['pending', 'sent', 'logged', 'failed'],
    })
      .notNull()
      .default('pending'),
    emailError: text('email_error'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_program_inquiries_created').on(table.createdAt)]
);

export const contactMessages = sqliteTable(
  'contact_messages',
  {
    id: text('id').primaryKey(),
    senderName: text('sender_name').notNull(),
    email: text('email').notNull(),
    topic: text('topic').notNull(),
    message: text('message').notNull(),
    emailStatus: text('email_status', {
      enum: ['pending', 'sent', 'logged', 'failed'],
    })
      .notNull()
      .default('pending'),
    emailError: text('email_error'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_contact_messages_created').on(table.createdAt)]
);
