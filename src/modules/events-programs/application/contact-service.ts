import crypto from 'node:crypto';
import { logger } from '@/lib/logger';
import { normalizeEmail, toIsoNoMs } from '@/modules/auth-media';
import type { ContactMessageEntity } from '../domain/program-entities';
import type { ContactMessageRepository } from '../domain/program-repositories';
import type { EmailNotificationService } from './email-service';
import { submitContactMessageSchema } from './program-schemas';

export class ContactService {
  constructor(
    private readonly contacts: ContactMessageRepository,
    private readonly emailService: EmailNotificationService
  ) {}

  async listMessages(): Promise<ContactMessageEntity[]> {
    return this.contacts.findAll();
  }

  async submitMessage(rawInput: unknown): Promise<ContactMessageEntity> {
    const parsed = submitContactMessageSchema.parse(rawInput);
    const email = normalizeEmail(parsed.email);

    const created = await this.contacts.create({
      id: crypto.randomUUID(),
      senderName: parsed.senderName,
      email,
      topic: parsed.topic,
      message: parsed.message,
      emailStatus: 'pending',
      emailError: null,
      createdAt: toIsoNoMs(new Date()),
    });

    logger.info(
      { event: 'ContactMessageSubmitted', messageId: created.id, topic: created.topic },
      'Contact message submitted'
    );

    const emailOutcome = await this.emailService.sendContactMessageAlert({
      senderName: created.senderName,
      email: created.email,
      topic: created.topic,
      message: created.message,
    });

    await this.contacts.updateEmailStatus(created.id, emailOutcome.status, emailOutcome.error);

    return {
      ...created,
      emailStatus: emailOutcome.status,
      emailError: emailOutcome.error,
    };
  }
}
