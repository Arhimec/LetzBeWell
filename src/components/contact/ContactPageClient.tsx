'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import { formatIsoDateShort, getEmailStatusBadge } from '@/lib/formatters';
import type { ContactMessageEntity } from '@/modules/events-programs';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';

const CONTACT_TOPICS = [
  'Kids & Schools / Maison Relais',
  'Parents & Caregiver Support',
  'Workplace Wellbeing Partnership',
  'Commune & Community Collaboration',
  'Volunteering & Grants',
  'General Question',
];

export function ContactPageClient() {
  const { isAuthenticated, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [senderName, setSenderName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(CONTACT_TOPICS[0] ?? 'General Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<ContactMessageEntity | null>(null);

  // Editor Contact Inbox state
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxItems, setInboxItems] = useState<ContactMessageEntity[]>([]);
  const [inboxLoading, setInboxLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await apiRequest<{ contactMessage: ContactMessageEntity }>('/api/contact', {
        method: 'POST',
        body: {
          senderName: senderName.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        },
      });
      setSubmittedMessage(result.contactMessage);
      showToast('Message sent! Thank you for reaching out to LetzBeWell.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedMessage(null);
    setSenderName('');
    setEmail('');
    setTopic(CONTACT_TOPICS[0] ?? 'General Question');
    setMessage('');
    setError(null);
  };

  const openInbox = async () => {
    setInboxOpen(true);
    setInboxLoading(true);
    try {
      const data = await apiRequest<{ items: ContactMessageEntity[] }>('/api/contact');
      setInboxItems(data.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setInboxOpen(false);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not load contact inbox.', 'error');
      }
    } finally {
      setInboxLoading(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 min-w-0">
      {/* Header */}
      <section className="bg-surface rounded-[22px] p-6 sm:p-10 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
            Get in Touch
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            Contact LetzBeWell a.s.b.l.
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Whether you are a parent, school coordinator, municipality, or HR team in Luxembourg,
            we would love to hear from you.
          </p>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => void openInbox()}
            className="btn-amber min-h-[46px] px-5 py-2.5 text-sm font-bold shrink-0 self-start lg:self-end"
          >
            View Contact Inbox
          </button>
        ) : null}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Info Sidebar */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="bg-surfaceLight rounded-[22px] p-6 sm:p-7 border border-neutralTone/20 space-y-4">
            <h2 className="font-headline text-xl font-bold text-ink">How We Connect</h2>
            <ul className="space-y-3 text-sm text-muted">
              <li className="flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-xl bg-primary-light text-primary-dark text-xs font-bold shrink-0">
                  LU
                </span>
                <span>
                  <strong className="text-ink block">Across All 12 Cantons</strong>
                  Registered nonprofit association (<em>a.s.b.l.</em>) based in Luxembourg.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-xl bg-secondary-light text-secondary-dark text-xs font-bold shrink-0">
                  4 Langs
                </span>
                <span>
                  <strong className="text-ink block">Multilingual Workshops</strong>
                  Programs delivered in Luxembourgish, French, German, and English.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-xl bg-tertiary-light text-tertiary-dark text-xs font-bold shrink-0">
                  48h
                </span>
                <span>
                  <strong className="text-ink block">Warm Human Reply</strong>
                  Our team responds to all inquiries within 2 working days.
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-primary-light/70 rounded-[22px] p-6 border border-primary/35 space-y-3">
            <h2 className="font-headline text-lg font-bold text-ink">
              Looking for specific workshops?
            </h2>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Use our Program Shop to pick one or more programs and send a bundled inquiry directly
              to our facilitators.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href="/programs"
                className="btn-primary min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center"
              >
                Shop Programs →
              </Link>
              <Link
                href="/events"
                className="btn-secondary min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold inline-flex items-center"
              >
                Upcoming Events
              </Link>
            </div>
          </div>
        </aside>

        {/* Contact Form Card */}
        <section className="lg:col-span-7 bg-surfaceLight rounded-[22px] p-6 sm:p-8 border border-neutralTone/20 shadow-xs">
          {submittedMessage ? (
            <div className="space-y-5 py-4">
              <span className="inline-block px-3 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                Message Received
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
                Thank you, {submittedMessage.senderName}!
              </h2>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                Your message about <strong className="text-ink">{submittedMessage.topic}</strong>{' '}
                has been saved and routed to the LetzBeWell team. We’ll reply to{' '}
                <strong className="text-ink">{submittedMessage.email}</strong> shortly.
              </p>
              {submittedMessage.emailStatus === 'failed' ? (
                <p className="text-xs font-medium text-tertiary-dark">
                  Note: Your message is safely stored in our staff inbox even though instant email
                  alerting experienced a temporary delay.
                </p>
              ) : null}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-primary min-h-[46px] px-6 py-2.5 text-sm font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-ink">
                Send Us a Message
              </h2>

              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
                >
                  {error}
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-bold text-ink mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    name="senderName"
                    type="text"
                    autoComplete="name"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your name"
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-bold text-ink mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.lu"
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-bold text-ink mb-1.5">
                  Topic *
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                >
                  {CONTACT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="contact-message" className="block text-xs font-bold text-ink">
                    Your Message *
                  </label>
                  <span className="text-[11px] text-muted">{message.length} / 5,000</span>
                </div>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  maxLength={5000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can LetzBeWell help your family, school, commune, or workplace?"
                  className="w-full px-4 py-3 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary min-h-[48px] px-7 py-3 text-sm font-semibold w-full sm:w-auto"
                >
                  {submitting ? 'Sending Message…' : 'Send Message'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Editor Contact Inbox Modal */}
      {isAuthenticated ? (
        <ModalDialog
          open={inboxOpen}
          onClose={() => setInboxOpen(false)}
          title="Contact Messages Inbox"
          subtitle="Messages submitted through the public Contact page."
          badge="Staff Inbox"
          maxWidthClass="sm:max-w-2xl"
        >
          {inboxLoading ? (
            <p className="text-sm text-muted py-4">Loading messages…</p>
          ) : inboxItems.length === 0 ? (
            <p className="text-sm text-muted py-4">No contact messages received yet.</p>
          ) : (
            <ul className="space-y-3">
              {inboxItems.map((item) => {
                const badge = getEmailStatusBadge(item.emailStatus);
                return (
                  <li
                    key={item.id}
                    className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-headline font-bold text-sm text-ink">
                          {item.senderName}
                        </p>
                        <p className="text-xs text-muted">
                          <a href={`mailto:${item.email}`} className="hover:underline">
                            {item.email}
                          </a>{' '}
                          • {formatIsoDateShort(item.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-surface text-xs font-semibold text-ink">
                          {item.topic}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-ink/90 whitespace-pre-wrap leading-relaxed">
                      {item.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </ModalDialog>
      ) : null}
    </div>
  );
}
