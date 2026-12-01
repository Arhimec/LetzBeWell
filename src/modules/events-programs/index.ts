import { getDatabaseHandle } from '@/db/client';
import { getSmtpConfig } from '@/lib/env';
import { EmailNotificationService } from './application/email-service';
import { EventService } from './application/event-service';
import { ContactService } from './application/contact-service';
import { ProgramInquiryService, ProgramService } from './application/program-service';
import { seedInitialEvents } from './application/seed-events';
import { seedInitialPrograms } from './application/seed-programs';
import type { MailTransport } from './domain/email-types';
import {
  DrizzleEventRegistrationRepository,
  DrizzleEventRepository,
} from './infrastructure/drizzle-event-repo';
import {
  DrizzleContactMessageRepository,
  DrizzleProgramInquiryRepository,
  DrizzleProgramRepository,
} from './infrastructure/drizzle-program-repo';
import { SmtpMailTransport } from './infrastructure/smtp-mail-transport';

export {
  EVENT_CATEGORIES,
  toEventDTO,
  type EmailDeliveryStatus,
  type EventCategory,
  type EventDTO,
  type EventEntity,
  type EventRegistrationEntity,
} from './domain/event-entities';
export {
  escapeHtml,
  stripHeaderNewlines,
  type ContactMessageEmailPayload,
  type MailSendResult,
  type MailTransport,
  type ProgramInquiryEmailPayload,
  type TransactionalEmailMessage,
} from './domain/email-types';
export type {
  AtomicReservationInput,
  EventRegistrationRepository,
  EventRepository,
} from './domain/event-repositories';
export {
  createEventSchema,
  eventCategoryQuerySchema,
  guestRsvpSchema,
  updateEventSchema,
} from './application/event-schemas';
export { EmailNotificationService, type EmailDispatchOutcome } from './application/email-service';
export { EventService } from './application/event-service';
export { seedInitialEvents } from './application/seed-events';
export {
  DrizzleEventRegistrationRepository,
  DrizzleEventRepository,
} from './infrastructure/drizzle-event-repo';
export { SmtpMailTransport } from './infrastructure/smtp-mail-transport';
export {
  BENEFICIARY_GROUPS,
  type BeneficiaryGroup,
  type ContactMessageEntity,
  type ProgramEntity,
  type ProgramInquiryEntity,
  type ProgramSnapshot,
} from './domain/program-entities';
export type {
  ContactMessageRepository,
  ProgramInquiryRepository,
  ProgramRepository,
} from './domain/program-repositories';
export {
  beneficiaryGroupQuerySchema,
  createProgramSchema,
  submitContactMessageSchema,
  submitProgramInquirySchema,
  updateProgramSchema,
} from './application/program-schemas';
export { ProgramInquiryService, ProgramService } from './application/program-service';
export { ContactService } from './application/contact-service';
export { seedInitialPrograms } from './application/seed-programs';
export {
  DrizzleContactMessageRepository,
  DrizzleProgramInquiryRepository,
  DrizzleProgramRepository,
} from './infrastructure/drizzle-program-repo';

let overrideTransport: MailTransport | null = null;

/**
 * Allows integration/security tests to inject a mock or failing MailTransport cleanly.
 */
export function setMailTransportForTesting(transport: MailTransport | null): void {
  overrideTransport = transport;
}

export function createEmailNotificationService(transport?: MailTransport): EmailNotificationService {
  const smtpConfig = getSmtpConfig();
  const activeTransport = transport ?? overrideTransport ?? new SmtpMailTransport(smtpConfig);
  return new EmailNotificationService(activeTransport, smtpConfig.orgNotificationEmail);
}

export function createEventServices(transport?: MailTransport) {
  const { db, sqlite } = getDatabaseHandle();
  const eventRepo = new DrizzleEventRepository(db);
  const registrationRepo = new DrizzleEventRegistrationRepository(db, sqlite);
  const emailService = createEmailNotificationService(transport);
  const eventService = new EventService(eventRepo, registrationRepo, emailService);

  return {
    eventRepo,
    registrationRepo,
    emailService,
    eventService,
    seedInitialEvents: () => seedInitialEvents(eventRepo, eventService),
  };
}

export function createProgramAndContactServices(transport?: MailTransport) {
  const { db } = getDatabaseHandle();
  const programRepo = new DrizzleProgramRepository(db);
  const inquiryRepo = new DrizzleProgramInquiryRepository(db);
  const contactRepo = new DrizzleContactMessageRepository(db);
  const emailService = createEmailNotificationService(transport);
  const programService = new ProgramService(programRepo);
  const inquiryService = new ProgramInquiryService(programRepo, inquiryRepo, emailService);
  const contactService = new ContactService(contactRepo, emailService);

  return {
    programRepo,
    inquiryRepo,
    contactRepo,
    emailService,
    programService,
    inquiryService,
    contactService,
    seedInitialPrograms: () => seedInitialPrograms(programRepo, programService),
  };
}
