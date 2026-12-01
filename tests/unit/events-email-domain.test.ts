import { describe, expect, it } from 'vitest';
import {
  EmailNotificationService,
  SmtpMailTransport,
  createEventSchema,
  escapeHtml,
  guestRsvpSchema,
  stripHeaderNewlines,
  toEventDTO,
  type MailTransport,
  type TransactionalEmailMessage,
} from '@/modules/events-programs';

describe('Events Domain & Email Helpers', () => {
  it('computes seatsRemaining and isFull accurately in toEventDTO', () => {
    const open = toEventDTO({
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Mindful Mornings',
      category: 'Adults',
      startsAt: '2026-12-12T10:00:00Z',
      endsAt: '2026-12-12T12:00:00Z',
      location: 'Neumünster',
      language: 'EN',
      priceLabel: 'Free',
      description: '',
      maxCapacity: 20,
      seatsReserved: 14,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:00:00Z',
    });
    expect(open.seatsRemaining).toBe(6);
    expect(open.isFull).toBe(false);

    const full = toEventDTO({ ...open, seatsReserved: 20 });
    expect(full.seatsRemaining).toBe(0);
    expect(full.isFull).toBe(true);
  });

  it('rejects invalid event time windows and out-of-range RSVP seat counts', () => {
    expect(() =>
      createEventSchema.parse({
        title: 'Bad Time',
        category: 'Kids',
        startsAt: '2026-12-12T12:00:00Z',
        endsAt: '2026-12-12T10:00:00Z',
        location: 'Luxembourg',
        maxCapacity: 10,
      })
    ).toThrow();

    expect(() =>
      guestRsvpSchema.parse({ fullName: 'Marc', email: 'marc@example.lu', seatsCount: 0 })
    ).toThrow();
    expect(() =>
      guestRsvpSchema.parse({ fullName: 'Marc', email: 'marc@example.lu', seatsCount: 11 })
    ).toThrow();
  });

  it('strips CR/LF header injection and HTML-escapes interpolated user strings in emails', async () => {
    expect(stripHeaderNewlines('Hello\r\nBcc: evil@attacker.example')).toBe(
      'Hello Bcc: evil@attacker.example'
    );
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );

    const sent: TransactionalEmailMessage[] = [];
    const mockTransport: MailTransport = {
      sendMail: async (msg) => {
        sent.push(msg);
        return { status: 'sent' };
      },
    };

    const emailService = new EmailNotificationService(mockTransport, 'hello@letzbewell.lu');

    const inquiryOutcome = await emailService.sendProgramInquiryEmails({
      requesterName: '<b>Marc</b>',
      email: 'marc@example.lu',
      organization: 'School <A>',
      message: 'Need <script>alert(1)</script> workshop',
      programTitles: ['Emotion Explorers'],
    });
    expect(inquiryOutcome.status).toBe('sent');
    expect(sent).toHaveLength(2);
    expect(sent[1]?.html).not.toContain('<script>');
    expect(sent[1]?.html).toContain('&lt;b&gt;Marc&lt;/b&gt;');

    const contactOutcome = await emailService.sendContactMessageAlert({
      senderName: 'Anna\r\nInjected',
      email: 'anna@example.lu',
      topic: 'Schools',
      message: 'Hello & welcome',
    });
    expect(contactOutcome.status).toBe('sent');
    expect(sent[2]?.subject).not.toContain('\r');
    expect(sent[2]?.subject).not.toContain('\n');
  });

  it('falls back cleanly to local logged status when SMTP_HOST is not configured', async () => {
    const devTransport = new SmtpMailTransport({
      host: null,
      port: 587,
      secure: false,
      user: null,
      pass: null,
      from: 'hello@letzbewell.lu',
      orgNotificationEmail: 'hello@letzbewell.lu',
    });

    const result = await devTransport.sendMail({
      to: 'guest@example.lu',
      subject: 'Test',
      text: 'Hello world',
      html: '<p>Hello world</p>',
    });
    expect(result).toEqual({ status: 'logged' });
  });
});
