export interface TransactionalEmailMessage {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailSendResult {
  status: 'sent' | 'logged';
}

export interface MailTransport {
  sendMail(message: TransactionalEmailMessage): Promise<MailSendResult>;
}

export interface ProgramInquiryEmailPayload {
  requesterName: string;
  email: string;
  phone?: string;
  organization?: string;
  groupSize?: string;
  message: string;
  programTitles: string[];
}

export interface ContactMessageEmailPayload {
  senderName: string;
  email: string;
  topic: string;
  message: string;
}

/**
 * Strips CR/LF characters from email header fields to prevent SMTP header injection.
 */
export function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Escapes HTML special characters for safe interpolation inside email templates.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
