'use client';

import React, { useMemo, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import {
  formatEventDateParts,
  formatIsoDateShort,
  fromDateTimeLocalValue,
  getEmailStatusBadge,
  toDateTimeLocalValue,
} from '@/lib/formatters';
import type {
  EventCategory,
  EventDTO,
  EventRegistrationEntity,
} from '@/modules/events-programs';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';

const CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Kids',
  'Adults',
  'Workplace',
  'Community',
];

function categoryBadgeClass(category: EventCategory): string {
  switch (category) {
    case 'Kids':
      return 'bg-primary-light text-primary-dark border-primary/35';
    case 'Adults':
      return 'bg-secondary-light text-secondary-dark border-secondary/35';
    case 'Workplace':
      return 'bg-tertiary-light text-tertiary-dark border-tertiary/35';
    default:
      return 'bg-surface text-ink border-neutralTone/30';
  }
}

interface EventFormState {
  title: string;
  category: EventCategory;
  startsAtLocal: string;
  endsAtLocal: string;
  location: string;
  language: string;
  priceLabel: string;
  description: string;
  maxCapacity: number;
}

function emptyEventForm(): EventFormState {
  const start = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  start.setUTCMinutes(0, 0, 0);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    title: '',
    category: 'Adults',
    startsAtLocal: toDateTimeLocalValue(start.toISOString()),
    endsAtLocal: toDateTimeLocalValue(end.toISOString()),
    location: '',
    language: 'EN',
    priceLabel: 'Free (Registration required)',
    description: '',
    maxCapacity: 20,
  };
}

export interface EventsPageClientProps {
  initialEvents: EventDTO[];
}

export function EventsPageClient({ initialEvents }: EventsPageClientProps) {
  const { isAuthenticated, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventDTO[]>(initialEvents);
  const [activeCategory, setActiveCategory] = useState<'All' | EventCategory>('All');

  // Guest RSVP state
  const [rsvpEvent, setRsvpEvent] = useState<EventDTO | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpSeats, setRsvpSeats] = useState(1);
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpConfirmed, setRsvpConfirmed] = useState<EventRegistrationEntity | null>(null);

  // Editor event modal state
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<EventFormState>(emptyEventForm);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Editor delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<EventDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Editor registrants viewer
  const [registrantsEvent, setRegistrantsEvent] = useState<EventDTO | null>(null);
  const [registrants, setRegistrants] = useState<EventRegistrationEntity[]>([]);
  const [registrantsLoading, setRegistrantsLoading] = useState(false);

  const filteredEvents = useMemo(() => {
    if (activeCategory === 'All') return events;
    return events.filter((ev) => ev.category === activeCategory);
  }, [events, activeCategory]);

  const refreshEvents = async () => {
    const data = await apiRequest<{ items: EventDTO[] }>('/api/events');
    setEvents(data.items);
    return data.items;
  };

  // Cleanly resets every RSVP field whenever opened for a new or different event
  const openRsvpModal = (ev: EventDTO) => {
    setRsvpEvent(ev);
    setRsvpName('');
    setRsvpEmail('');
    setRsvpSeats(1);
    setRsvpError(null);
    setRsvpConfirmed(null);
  };

  const closeRsvpModal = () => {
    setRsvpEvent(null);
    setRsvpName('');
    setRsvpEmail('');
    setRsvpSeats(1);
    setRsvpError(null);
    setRsvpConfirmed(null);
  };

  const handleRsvpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!rsvpEvent) return;
    setRsvpError(null);
    setRsvpBusy(true);

    try {
      const result = await apiRequest<{
        event: EventDTO;
        registration: EventRegistrationEntity;
      }>(`/api/events/${rsvpEvent.id}/rsvp`, {
        method: 'POST',
        body: {
          fullName: rsvpName.trim(),
          email: rsvpEmail.trim(),
          seatsCount: rsvpSeats,
        },
      });

      setEvents((prev) =>
        prev.map((item) => (item.id === result.event.id ? result.event : item))
      );
      setRsvpEvent(result.event);
      setRsvpConfirmed(result.registration);
      showToast(`Confirmed ${result.registration.seatsCount} spot(s) for "${result.event.title}".`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setRsvpError(
          'Sorry — another visitor just took the remaining spot(s). Live availability has been refreshed below.'
        );
        try {
          const fresh = await refreshEvents();
          const updated = fresh.find((item) => item.id === rsvpEvent.id) ?? null;
          setRsvpEvent(updated);
          if (updated && updated.seatsRemaining > 0 && rsvpSeats > updated.seatsRemaining) {
            setRsvpSeats(updated.seatsRemaining);
          }
        } catch {
          // Ignore refresh error
        }
      } else {
        setRsvpError(
          err instanceof Error ? err.message : 'Unable to complete registration. Please try again.'
        );
      }
    } finally {
      setRsvpBusy(false);
    }
  };

  const openCreateEvent = () => {
    setEditorMode('create');
    setEditingEventId(null);
    setEventForm(emptyEventForm());
    setSaveError(null);
  };

  const openEditEvent = (ev: EventDTO) => {
    setEditorMode('edit');
    setEditingEventId(ev.id);
    setEventForm({
      title: ev.title,
      category: ev.category,
      startsAtLocal: toDateTimeLocalValue(ev.startsAt),
      endsAtLocal: toDateTimeLocalValue(ev.endsAt),
      location: ev.location,
      language: ev.language,
      priceLabel: ev.priceLabel,
      description: ev.description,
      maxCapacity: ev.maxCapacity,
    });
    setSaveError(null);
  };

  const handleSaveEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);
    setSaveBusy(true);

    const payload = {
      title: eventForm.title.trim(),
      category: eventForm.category,
      startsAt: fromDateTimeLocalValue(eventForm.startsAtLocal),
      endsAt: fromDateTimeLocalValue(eventForm.endsAtLocal),
      location: eventForm.location.trim(),
      language: eventForm.language.trim() || 'EN',
      priceLabel: eventForm.priceLabel.trim() || 'Free',
      description: eventForm.description.trim(),
      maxCapacity: Number(eventForm.maxCapacity),
    };

    try {
      if (editorMode === 'create') {
        await apiRequest<{ event: EventDTO }>('/api/events', {
          method: 'POST',
          body: payload,
        });
        showToast(`Published event "${payload.title}" live.`);
      } else if (editorMode === 'edit' && editingEventId) {
        await apiRequest<{ event: EventDTO }>(`/api/events/${editingEventId}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast(`Updated event "${payload.title}" live.`);
      }
      await refreshEvents();
      setEditorMode(null);
      setEditingEventId(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setEditorMode(null);
        handleSessionExpired();
      } else {
        setSaveError(err instanceof Error ? err.message : 'Could not save event.');
      }
    } finally {
      setSaveBusy(false);
    }
  };

  const handleConfirmDeleteEvent = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/events/${deleteTarget.id}`, { method: 'DELETE' });
      const title = deleteTarget.title;
      setEvents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(`Deleted event "${title}".`, 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete event.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const openRegistrants = async (ev: EventDTO) => {
    setRegistrantsEvent(ev);
    setRegistrants([]);
    setRegistrantsLoading(true);
    try {
      const data = await apiRequest<{
        event: EventDTO;
        registrations: EventRegistrationEntity[];
      }>(`/api/events/${ev.id}/registrations`);
      setRegistrantsEvent(data.event);
      setRegistrants(data.registrations);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setRegistrantsEvent(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not load registrants.', 'error');
      }
    } finally {
      setRegistrantsLoading(false);
    }
  };

  const maxSelectableSeats = rsvpEvent ? Math.min(rsvpEvent.seatsRemaining, 10) : 1;

  return (
    <div className="space-y-8 sm:space-y-10 min-w-0">
      {/* Page Hero Header */}
      <section className="bg-surface rounded-[22px] p-6 sm:p-10 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-primary-light text-primary-dark text-xs font-bold">
            Workshops &amp; Community Calendar
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            Upcoming Events &amp; Ateliers
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Reserve your spot directly — no account required. Live remaining seats update in real
            time and confirmation details are sent to your inbox.
          </p>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={openCreateEvent}
            className="btn-primary min-h-[46px] px-5 py-2.5 text-sm font-semibold shrink-0 self-start lg:self-end"
          >
            + Add Event
          </button>
        ) : null}
      </section>

      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter events by audience"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                active
                  ? 'bg-ink text-canvas shadow-xs'
                  : 'bg-surface text-ink/85 hover:bg-surfaceLight border border-neutralTone/20'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="bg-surfaceLight rounded-[22px] p-8 sm:p-12 border border-neutralTone/20 text-center space-y-4">
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-ink">
            No upcoming events in {activeCategory} right now
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            Browse all categories to discover upcoming workshops across Luxembourg.
          </p>
          {activeCategory !== 'All' ? (
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="btn-secondary min-h-[44px] px-5 py-2 text-sm font-semibold"
            >
              View All Events
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {filteredEvents.map((ev) => {
            const parts = formatEventDateParts(ev.startsAt, ev.endsAt);
            return (
              <article
                key={ev.id}
                className="bg-surfaceLight rounded-[22px] p-5 sm:p-6 border border-neutralTone/20 shadow-xs flex flex-col md:flex-row gap-5 items-stretch md:items-center justify-between"
              >
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start min-w-0 flex-1">
                  {/* Warm Calendar Date Pill */}
                  <div className="w-full sm:w-20 shrink-0 rounded-2xl bg-primary-light border border-primary/35 px-4 py-3 sm:py-3.5 flex sm:flex-col items-center justify-between sm:justify-center text-center gap-1">
                    <span className="text-xs font-bold tracking-wider uppercase text-primary-dark">
                      {parts.month}
                    </span>
                    <span className="font-headline text-2xl sm:text-3xl font-bold text-ink leading-none">
                      {parts.day}
                    </span>
                    <span className="text-[11px] font-semibold text-muted">{parts.year}</span>
                  </div>

                  {/* Event Details */}
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${categoryBadgeClass(
                          ev.category
                        )}`}
                      >
                        {ev.category}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-surface text-xs font-semibold text-muted">
                        {ev.language}
                      </span>
                      {ev.isFull ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-tertiary-light text-tertiary-dark text-xs font-bold">
                          Full
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                          {ev.seatsRemaining} of {ev.maxCapacity} spots left
                        </span>
                      )}
                    </div>

                    <h2 className="font-headline text-lg sm:text-xl font-bold text-ink leading-snug">
                      {ev.title}
                    </h2>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-muted">
                      <span>🕒 {parts.timeRange}</span>
                      <span>📍 {ev.location}</span>
                      <span>🎟️ {ev.priceLabel}</span>
                    </div>

                    {ev.description ? (
                      <p className="text-xs sm:text-sm text-muted leading-relaxed pt-0.5">
                        {ev.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 shrink-0 md:items-end">
                  <button
                    type="button"
                    disabled={ev.isFull}
                    onClick={() => openRsvpModal(ev)}
                    className="btn-primary min-h-[46px] px-5 py-2.5 text-sm font-semibold w-full md:w-auto"
                  >
                    {ev.isFull ? 'Event Full' : 'Register / RSVP'}
                  </button>

                  {isAuthenticated ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void openRegistrants(ev)}
                        className="btn-secondary min-h-[38px] px-3 text-xs font-semibold"
                      >
                        View Registrants ({ev.seatsReserved})
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditEvent(ev)}
                        className="btn-outlined min-h-[38px] px-3 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ev)}
                        className="min-h-[38px] px-3 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
                      >
                        Delete
                      </button>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Guest RSVP Modal */}
      <ModalDialog
        open={rsvpEvent !== null}
        onClose={closeRsvpModal}
        title={rsvpEvent?.title ?? 'Event Registration'}
        subtitle={
          rsvpEvent
            ? `${formatEventDateParts(rsvpEvent.startsAt, rsvpEvent.endsAt).fullDate} • ${rsvpEvent.location}`
            : undefined
        }
        badge="Workshop Registration"
        maxWidthClass="sm:max-w-md"
      >
        {rsvpConfirmed && rsvpEvent ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-secondary-light border border-secondary/35 p-4 space-y-2">
              <p className="font-headline font-bold text-base text-secondary-dark">
                You’re registered!
              </p>
              <p className="text-sm text-ink">
                Reserved <strong>{rsvpConfirmed.seatsCount}</strong>{' '}
                {rsvpConfirmed.seatsCount === 1 ? 'spot' : 'spots'} for{' '}
                <strong>{rsvpConfirmed.fullName}</strong> ({rsvpConfirmed.email}).
              </p>
              {rsvpConfirmed.emailStatus === 'failed' ? (
                <p className="text-xs text-tertiary-dark font-medium">
                  Your spot is safely reserved, though we couldn’t deliver the confirmation email
                  right now. Please screenshot or save these event details for your records.
                </p>
              ) : (
                <p className="text-xs text-secondary-dark">
                  A confirmation email has been sent to {rsvpConfirmed.email}.
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeRsvpModal}
                className="btn-primary min-h-[44px] px-6 py-2.5 text-sm font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        ) : rsvpEvent ? (
          <form onSubmit={handleRsvpSubmit} className="space-y-4">
            {rsvpError ? (
              <div
                role="alert"
                className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
              >
                {rsvpError}
              </div>
            ) : null}

            {rsvpEvent.isFull ? (
              <p className="text-sm font-semibold text-tertiary-dark">
                This event is now full (0 spots remaining).
              </p>
            ) : (
              <>
                <p className="text-xs font-semibold text-secondary-dark">
                  {rsvpEvent.seatsRemaining} of {rsvpEvent.maxCapacity} spots currently available
                </p>

                <div>
                  <label htmlFor="rsvp-full-name" className="block text-xs font-bold text-ink mb-1">
                    Full Name *
                  </label>
                  <input
                    id="rsvp-full-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    autoFocus
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Your name"
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                  />
                </div>

                <div>
                  <label htmlFor="rsvp-email" className="block text-xs font-bold text-ink mb-1">
                    Email Address *
                  </label>
                  <input
                    id="rsvp-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    value={rsvpEmail}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                    placeholder="you@example.lu"
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                  />
                </div>

                <div>
                  <label htmlFor="rsvp-seats" className="block text-xs font-bold text-ink mb-1">
                    Number of Seats *
                  </label>
                  <select
                    id="rsvp-seats"
                    value={rsvpSeats}
                    onChange={(e) => setRsvpSeats(Number(e.target.value))}
                    className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    {Array.from({ length: maxSelectableSeats }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Seat' : 'Seats'}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeRsvpModal}
                disabled={rsvpBusy}
                className="btn-secondary min-h-[46px] sm:min-h-[42px] px-5 text-sm font-semibold"
              >
                Cancel
              </button>
              {!rsvpEvent.isFull ? (
                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className="btn-primary min-h-[46px] sm:min-h-[42px] px-6 text-sm font-semibold"
                >
                  {rsvpBusy ? 'Reserving…' : 'Confirm Registration'}
                </button>
              ) : null}
            </div>
          </form>
        ) : null}
      </ModalDialog>

      {/* Editor Add/Edit Event Modal */}
      {isAuthenticated ? (
        <>
          <ModalDialog
            open={editorMode !== null}
            onClose={saveBusy ? () => undefined : () => setEditorMode(null)}
            title={editorMode === 'create' ? 'Add New Event' : 'Edit Event'}
            subtitle="Changes go live on the public calendar immediately."
            badge="Event Manager"
            maxWidthClass="sm:max-w-xl"
            dismissOnBackdrop={false}
          >
            <form onSubmit={handleSaveEvent} className="space-y-4">
              {saveError ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
                >
                  {saveError}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Category *</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, category: e.target.value as EventCategory })
                    }
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    {(['Kids', 'Adults', 'Workplace', 'Community'] as const).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Max Capacity *</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    required
                    value={eventForm.maxCapacity}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, maxCapacity: Number(e.target.value) })
                    }
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Start Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.startsAtLocal}
                    onChange={(e) => setEventForm({ ...eventForm, startsAtLocal: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">End Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.endsAtLocal}
                    onChange={(e) => setEventForm({ ...eventForm, endsAtLocal: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  placeholder="e.g. Abbaye de Neumünster, Luxembourg City"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Language(s)</label>
                  <input
                    type="text"
                    value={eventForm.language}
                    onChange={(e) => setEventForm({ ...eventForm, language: e.target.value })}
                    placeholder="e.g. EN / FR"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Price Label</label>
                  <input
                    type="text"
                    value={eventForm.priceLabel}
                    onChange={(e) => setEventForm({ ...eventForm, priceLabel: e.target.value })}
                    placeholder="Free (Registration required)"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Description</label>
                <textarea
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saveBusy}
                  onClick={() => setEditorMode(null)}
                  className="btn-secondary min-h-[44px] px-5 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveBusy}
                  className="btn-primary min-h-[44px] px-6 text-sm font-semibold"
                >
                  {saveBusy ? 'Saving Live…' : 'Save Live'}
                </button>
              </div>
            </form>
          </ModalDialog>

          {/* Registrants Modal */}
          <ModalDialog
            open={registrantsEvent !== null}
            onClose={() => setRegistrantsEvent(null)}
            title={registrantsEvent ? `Registrants — ${registrantsEvent.title}` : 'Registrants'}
            subtitle={
              registrantsEvent
                ? `${registrantsEvent.seatsReserved} of ${registrantsEvent.maxCapacity} seats reserved (${registrantsEvent.seatsRemaining} remaining)`
                : undefined
            }
            badge="Attendee List"
            maxWidthClass="sm:max-w-2xl"
          >
            {registrantsLoading ? (
              <p className="text-sm text-muted py-4">Loading registrants…</p>
            ) : registrants.length === 0 ? (
              <p className="text-sm text-muted py-4">No guest registrations yet for this event.</p>
            ) : (
              <ul className="space-y-2.5">
                {registrants.map((reg) => {
                  const badge = getEmailStatusBadge(reg.emailStatus);
                  return (
                    <li
                      key={reg.id}
                      className="rounded-2xl bg-canvas border border-neutralTone/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-headline font-bold text-sm text-ink">
                          {reg.fullName}{' '}
                          <span className="font-sans font-semibold text-xs text-primary-dark">
                            ({reg.seatsCount} {reg.seatsCount === 1 ? 'seat' : 'seats'})
                          </span>
                        </p>
                        <p className="text-xs text-muted truncate">
                          <a href={`mailto:${reg.email}`} className="hover:underline">
                            {reg.email}
                          </a>{' '}
                          • {formatIsoDateShort(reg.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`self-start sm:self-center px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </ModalDialog>

          <ConfirmDialog
            open={deleteTarget !== null}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDeleteEvent}
            title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Event?'}
            description="This will permanently remove the event and all of its registration records from the calendar."
            confirmLabel="Delete Event"
            busy={deleteBusy}
          />
        </>
      ) : null}
    </div>
  );
}
