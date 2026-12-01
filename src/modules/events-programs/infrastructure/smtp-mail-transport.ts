import nodemailer from 'nodemailer';
import { getSmtpConfig, type SmtpConfig } from '@/lib/env';
import { logger } from '@/lib/logger';
import {
  stripHeaderNewlines,
  type MailSendResult,
  type MailTransport,
  type TransactionalEmailMessage,
} from '../domain/email-types';

const SMTP_TIMEOUT_MS = 5000;

export class SmtpMailTransport implements MailTransport {
  private readonly config: SmtpConfig;

  constructor(config: SmtpConfig = getSmtpConfig()) {
    this.config = config;
  }

  async sendMail(message: TransactionalEmailMessage): Promise<MailSendResult> {
    const cleanTo = stripHeaderNewlines(message.to);
    const cleanSubject = stripHeaderNewlines(message.subject);
    const cleanReplyTo = message.replyTo ? stripHeaderNewlines(message.replyTo) : undefined;

    if (!this.config.host) {
      logger.info(
        {
          event: 'DevMailFallback',
          to: cleanTo,
          subject: cleanSubject,
          preview: message.text.slice(0, 160),
        },
        'SMTP_HOST not configured — logged transactional email locally'
      );
      return { status: 'logged' };
    }

    const transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      ...(this.config.user && this.config.pass
        ? {
            auth: {
              user: this.config.user,
              pass: this.config.pass,
            },
          }
        : {}),
    });

    await transporter.sendMail({
      from: this.config.from,
      to: cleanTo,
      replyTo: cleanReplyTo,
      subject: cleanSubject,
      text: message.text,
      html: message.html,
    });

    return { status: 'sent' };
  }
}
