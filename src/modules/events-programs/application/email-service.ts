import { logger } from '@/lib/logger';
import {
  escapeHtml,
  stripHeaderNewlines,
  type ContactMessageEmailPayload,
  type MailTransport,
  type ProgramInquiryEmailPayload,
} from '../domain/email-types';
import type {
  EmailDeliveryStatus,
  EventEntity,
  EventRegistrationEntity,
} from '../domain/event-entities';

export interface EmailDispatchOutcome {
  status: Exclude<EmailDeliveryStatus, 'pending'>;
  error: string | null;
}

function formatReadableDateRange(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const dateStr = start.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const startTime = start.toISOString().slice(11, 16);
  const endTime = end.toISOString().slice(11, 16);
  return `${dateStr} • ${startTime}–${endTime} UTC`;
}

export class EmailNotificationService {
  constructor(
    private readonly transport: MailTransport,
    private readonly orgNotificationEmail: string
  ) {}

  async sendEventRsvpConfirmation(
    event: EventEntity,
    registration: EventRegistrationEntity
  ): Promise<EmailDispatchOutcome> {
    const when = formatReadableDateRange(event.startsAt, event.endsAt);
    const subject = stripHeaderNewlines(`Registration Confirmed: ${event.title} — LetzBeWell`);
    const to = stripHeaderNewlines(registration.email);

    const text = [
      `Hello ${registration.fullName},`,
      '',
      `Your registration for "${event.title}" is confirmed!`,
      '',
      `When: ${when}`,
      `Where: ${event.location}`,
      `Seats reserved: ${registration.seatsCount}`,
      `Fee: ${event.priceLabel}`,
      '',
      'We look forward to welcoming you.',
      'Warm regards,',
      'LetzBeWell a.s.b.l. — Luxembourg',
    ].join('\n');

    const html = `
      <div style="font-family: sans-serif; color: #26221C; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4B3602;">Registration Confirmed</h2>
        <p>Hello ${escapeHtml(registration.fullName)},</p>
        <p>Your spot for <strong>${escapeHtml(event.title)}</strong> is reserved.</p>
        <div style="background: #F5F3EE; border-radius: 12px; padding: 16px; margin: 16px 0;">
          <p style="margin: 4px 0;"><strong>When:</strong> ${escapeHtml(when)}</p>
          <p style="margin: 4px 0;"><strong>Where:</strong> ${escapeHtml(event.location)}</p>
          <p style="margin: 4px 0;"><strong>Seats reserved:</strong> ${registration.seatsCount}</p>
          <p style="margin: 4px 0;"><strong>Fee:</strong> ${escapeHtml(event.priceLabel)}</p>
        </div>
        <p>Warm regards,<br/>LetzBeWell a.s.b.l. — Luxembourg</p>
      </div>
    `.trim();

    return this.dispatchSafe('event_rsvp_confirmation', { to, subject, text, html });
  }

  async sendProgramInquiryEmails(
    payload: ProgramInquiryEmailPayload
  ): Promise<EmailDispatchOutcome> {
    const programsListText = payload.programTitles.map((t) => `- ${t}`).join('\n');
    const programsListHtml = payload.programTitles
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join('');

    const visitorOutcome = await this.dispatchSafe('program_inquiry_receipt', {
      to: stripHeaderNewlines(payload.email),
      subject: stripHeaderNewlines('We received your LetzBeWell program inquiry'),
      text: [
        `Hello ${payload.requesterName},`,
        '',
        'Thank you for inquiring about LetzBeWell programs:',
        programsListText,
        '',
        'A member of our team in Luxembourg will reply within 1-2 business days.',
        'Warm regards,',
        'LetzBeWell a.s.b.l.',
      ].join('\n'),
      html: `
        <div style="font-family: sans-serif; color: #26221C; max-width: 600px;">
          <h2 style="color: #114233;">Thank you for your program inquiry</h2>
          <p>Hello ${escapeHtml(payload.requesterName)},</p>
          <p>We received your inquiry for the following programs:</p>
          <ul>${programsListHtml}</ul>
          <p>A member of our team in Luxembourg will reply within 1–2 business days.</p>
        </div>
      `.trim(),
    });

    const staffOutcome = await this.dispatchSafe('program_inquiry_staff_alert', {
      to: stripHeaderNewlines(this.orgNotificationEmail),
      replyTo: stripHeaderNewlines(payload.email),
      subject: stripHeaderNewlines(`New Program Inquiry from ${payload.requesterName}`),
      text: [
        `Requester: ${payload.requesterName} (${payload.email})`,
        payload.phone ? `Phone: ${payload.phone}` : null,
        payload.organization ? `Organization: ${payload.organization}` : null,
        payload.groupSize ? `Estimated Group Size: ${payload.groupSize}` : null,
        '',
        'Selected Programs:',
        programsListText,
        '',
        'Message:',
        payload.message,
      ]
        .filter((line): line is string => line !== null)
        .join('\n'),
      html: `
        <div style="font-family: sans-serif; color: #26221C; max-width: 600px;">
          <h2>New Program Inquiry</h2>
          <p><strong>Requester:</strong> ${escapeHtml(payload.requesterName)} (${escapeHtml(payload.email)})</p>
          ${payload.phone ? `<p><strong>Phone:</strong> ${escapeHtml(payload.phone)}</p>` : ''}
          ${payload.organization ? `<p><strong>Organization:</strong> ${escapeHtml(payload.organization)}</p>` : ''}
          ${payload.groupSize ? `<p><strong>Group Size:</strong> ${escapeHtml(payload.groupSize)}</p>` : ''}
          <h3>Selected Programs</h3>
          <ul>${programsListHtml}</ul>
          <h3>Message</h3>
          <p>${escapeHtml(payload.message)}</p>
        </div>
      `.trim(),
    });

    if (visitorOutcome.status === 'failed' || staffOutcome.status === 'failed') {
      return {
        status: 'failed',
        error: visitorOutcome.error ?? staffOutcome.error,
      };
    }

    return visitorOutcome;
  }

  async sendContactMessageAlert(
    payload: ContactMessageEmailPayload
  ): Promise<EmailDispatchOutcome> {
    return this.dispatchSafe('contact_message_alert', {
      to: stripHeaderNewlines(this.orgNotificationEmail),
      replyTo: stripHeaderNewlines(payload.email),
      subject: stripHeaderNewlines(`[LetzBeWell Contact] ${payload.topic} — ${payload.senderName}`),
      text: [
        `From: ${payload.senderName} <${payload.email}>`,
        `Topic: ${payload.topic}`,
        '',
        payload.message,
      ].join('\n'),
      html: `
        <div style="font-family: sans-serif; color: #26221C; max-width: 600px;">
          <h2>New Contact Message</h2>
          <p><strong>From:</strong> ${escapeHtml(payload.senderName)} (${escapeHtml(payload.email)})</p>
          <p><strong>Topic:</strong> ${escapeHtml(payload.topic)}</p>
          <p>${escapeHtml(payload.message)}</p>
        </div>
      `.trim(),
    });
  }

  private async dispatchSafe(
    kind: string,
    message: { to: string; replyTo?: string; subject: string; text: string; html: string }
  ): Promise<EmailDispatchOutcome> {
    try {
      const result = await this.transport.sendMail(message);
      logger.info(
        { event: 'TransactionalEmailDispatched', kind, status: result.status },
        'Transactional email dispatched'
      );
      return { status: result.status, error: null };
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : 'Unknown SMTP error';
      logger.error(
        { event: 'TransactionalEmailDispatched', kind, status: 'failed', err: errMessage },
        'Transactional email failed (booking/submission still persisted)'
      );
      return { status: 'failed', error: errMessage.slice(0, 300) };
    }
  }
}
