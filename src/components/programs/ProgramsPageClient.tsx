'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import { formatIsoDateShort, getEmailStatusBadge } from '@/lib/formatters';
import type {
  BeneficiaryGroup,
  ProgramEntity,
  ProgramInquiryEntity,
} from '@/modules/events-programs';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';
import {
  BENEFICIARY_GROUP_META,
  BENEFICIARY_GROUP_ORDER,
  addProgramToBasket,
  loadBasketIds,
  removeProgramFromBasket,
  saveBasketIds,
  toggleProgramInBasket,
} from './inquiry-basket';

interface ProgramFormState {
  title: string;
  beneficiaryGroup: BeneficiaryGroup;
  summary: string;
  details: string;
  targetAudience: string;
  outcome: string;
  sortOrder: number;
}

function emptyProgramForm(group: BeneficiaryGroup): ProgramFormState {
  return {
    title: '',
    beneficiaryGroup: group,
    summary: '',
    details: '',
    targetAudience: '',
    outcome: '',
    sortOrder: 0,
  };
}

export interface ProgramsPageClientProps {
  initialPrograms: ProgramEntity[];
  initialGroup: BeneficiaryGroup;
}

export function ProgramsPageClient({
  initialPrograms,
  initialGroup,
}: ProgramsPageClientProps) {
  const { isAuthenticated, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [programs, setPrograms] = useState<ProgramEntity[]>(initialPrograms);
  const [activeGroup, setActiveGroup] = useState<BeneficiaryGroup>(initialGroup);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [basketHydrated, setBasketHydrated] = useState(false);

  // Inquiry Modal state
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqOrg, setReqOrg] = useState('');
  const [reqGroupSize, setReqGroupSize] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquiryConfirmed, setInquiryConfirmed] = useState<ProgramInquiryEntity | null>(null);

  // Editor CRUD state
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [programForm, setProgramForm] = useState<ProgramFormState>(() =>
    emptyProgramForm(initialGroup)
  );
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ProgramEntity | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Editor Inquiries Inbox state
  const [inquiriesOpen, setInquiriesOpen] = useState(false);
  const [inquiries, setInquiries] = useState<ProgramInquiryEntity[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);

  // Hydrate basket from sessionStorage once on client mount
  useEffect(() => {
    const validIds = new Set(initialPrograms.map((p) => p.id));
    const stored = loadBasketIds().filter((id) => validIds.has(id));
    setSelectedIds(stored);
    setBasketHydrated(true);
  }, [initialPrograms]);

  useEffect(() => {
    if (basketHydrated) {
      saveBasketIds(selectedIds);
    }
  }, [selectedIds, basketHydrated]);

  const activeGroupMeta = BENEFICIARY_GROUP_META[activeGroup];

  const visiblePrograms = useMemo(
    () => programs.filter((p) => p.beneficiaryGroup === activeGroup),
    [programs, activeGroup]
  );

  const selectedPrograms = useMemo(() => {
    const byId = new Map(programs.map((p) => [p.id, p]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((item): item is ProgramEntity => Boolean(item));
  }, [programs, selectedIds]);

  const refreshPrograms = async () => {
    const data = await apiRequest<{ items: ProgramEntity[] }>('/api/programs');
    setPrograms(data.items);
  };

  const handleToggleProgram = (programId: string) => {
    setSelectedIds((prev) => toggleProgramInBasket(prev, programId));
  };

  const handleInquireNowSingle = (programId: string) => {
    setSelectedIds((prev) => addProgramToBasket(prev, programId));
    setInquiryConfirmed(null);
    setInquiryError(null);
    setInquiryOpen(true);
  };

  const openInquiryModal = () => {
    setInquiryConfirmed(null);
    setInquiryError(null);
    setInquiryOpen(true);
  };

  const closeInquiryModal = () => {
    setInquiryOpen(false);
    setInquiryError(null);
    if (inquiryConfirmed) {
      setInquiryConfirmed(null);
    }
  };

  const handleSubmitInquiry = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedPrograms.length === 0) {
      setInquiryError('Please select at least one program from the catalog first.');
      return;
    }

    setInquiryError(null);
    setInquiryBusy(true);

    try {
      const result = await apiRequest<{ inquiry: ProgramInquiryEntity }>('/api/program-inquiries', {
        method: 'POST',
        body: {
          requesterName: reqName.trim(),
          email: reqEmail.trim(),
          phone: reqPhone.trim(),
          organization: reqOrg.trim(),
          groupSize: reqGroupSize.trim(),
          message: reqMessage.trim(),
          programIds: selectedPrograms.map((p) => p.id),
        },
      });

      setInquiryConfirmed(result.inquiry);
      setSelectedIds([]);
      setReqName('');
      setReqEmail('');
      setReqPhone('');
      setReqOrg('');
      setReqGroupSize('');
      setReqMessage('');
      showToast('Program inquiry sent! Our team will be in touch soon.');
    } catch (err) {
      setInquiryError(
        err instanceof Error ? err.message : 'Unable to send inquiry. Please try again.'
      );
    } finally {
      setInquiryBusy(false);
    }
  };

  const openCreateProgram = () => {
    setEditorMode('create');
    setEditingProgramId(null);
    setProgramForm(emptyProgramForm(activeGroup));
    setSaveError(null);
  };

  const openEditProgram = (program: ProgramEntity) => {
    setEditorMode('edit');
    setEditingProgramId(program.id);
    setProgramForm({
      title: program.title,
      beneficiaryGroup: program.beneficiaryGroup,
      summary: program.summary,
      details: program.details,
      targetAudience: program.targetAudience,
      outcome: program.outcome,
      sortOrder: program.sortOrder,
    });
    setSaveError(null);
  };

  const handleSaveProgram = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);
    setSaveBusy(true);

    const payload = {
      title: programForm.title.trim(),
      beneficiaryGroup: programForm.beneficiaryGroup,
      summary: programForm.summary.trim(),
      details: programForm.details.trim(),
      targetAudience: programForm.targetAudience.trim(),
      outcome: programForm.outcome.trim(),
      sortOrder: Number(programForm.sortOrder) || 0,
    };

    try {
      if (editorMode === 'create') {
        await apiRequest<{ program: ProgramEntity }>('/api/programs', {
          method: 'POST',
          body: payload,
        });
        showToast(`Added program "${payload.title}" live.`);
      } else if (editorMode === 'edit' && editingProgramId) {
        await apiRequest<{ program: ProgramEntity }>(`/api/programs/${editingProgramId}`, {
          method: 'PATCH',
          body: payload,
        });
        showToast(`Updated program "${payload.title}" live.`);
      }
      await refreshPrograms();
      setActiveGroup(payload.beneficiaryGroup);
      setEditorMode(null);
      setEditingProgramId(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setEditorMode(null);
        handleSessionExpired();
      } else {
        setSaveError(err instanceof Error ? err.message : 'Could not save program.');
      }
    } finally {
      setSaveBusy(false);
    }
  };

  const handleConfirmDeleteProgram = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/programs/${deleteTarget.id}`, { method: 'DELETE' });
      const title = deleteTarget.title;
      setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setSelectedIds((prev) => removeProgramFromBasket(prev, deleteTarget.id));
      setDeleteTarget(null);
      showToast(`Deleted program "${title}".`, 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete program.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const openInquiriesInbox = async () => {
    setInquiriesOpen(true);
    setInquiriesLoading(true);
    try {
      const data = await apiRequest<{ items: ProgramInquiryEntity[] }>('/api/program-inquiries');
      setInquiries(data.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setInquiriesOpen(false);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not load inquiries.', 'error');
      }
    } finally {
      setInquiriesLoading(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 min-w-0">
      {/* Header */}
      <section className="bg-surface rounded-[22px] p-6 sm:p-10 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
            Shop Programs • Tailored Inquiry
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            Wellbeing Programs for Every Community
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Explore our workshops by audience, select one or more programs you are interested in,
            and send a single tailored inquiry — no online checkout required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={openCreateProgram}
                className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold"
              >
                + Add Program
              </button>
              <button
                type="button"
                onClick={() => void openInquiriesInbox()}
                className="btn-amber min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold"
              >
                View Inquiries
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={openInquiryModal}
            className="btn-outlined min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold"
          >
            Inquiry Basket ({selectedPrograms.length})
          </button>
        </div>
      </section>

      {/* Beneficiary Group Tabs */}
      <div
        role="tablist"
        aria-label="Beneficiary groups"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {BENEFICIARY_GROUP_ORDER.map((groupId) => {
          const meta = BENEFICIARY_GROUP_META[groupId];
          const active = activeGroup === groupId;
          const count = programs.filter((p) => p.beneficiaryGroup === groupId).length;
          return (
            <button
              key={groupId}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveGroup(groupId)}
              className={`shrink-0 min-h-[46px] px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition flex items-center gap-2 ${
                active
                  ? 'bg-ink text-canvas shadow-xs'
                  : 'bg-surface text-ink/85 hover:bg-surfaceLight border border-neutralTone/20'
              }`}
            >
              <span>{meta.tabLabel}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  active ? 'bg-white/20 text-canvas' : 'bg-surfaceLight text-muted'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Group Overview Banner */}
      <section className={`rounded-[22px] p-6 sm:p-8 border ${activeGroupMeta.cardTintClass} space-y-2`}>
        <span
          className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${activeGroupMeta.badgeClass}`}
        >
          {activeGroupMeta.tabLabel}
        </span>
        <h2 className="font-headline text-2xl sm:text-3xl font-bold text-ink">
          {activeGroupMeta.title}
        </h2>
        <p className="text-sm sm:text-base font-medium text-ink/80">{activeGroupMeta.subtitle}</p>
        <p className="text-sm text-muted max-w-3xl leading-relaxed">
          {activeGroupMeta.description}
        </p>
      </section>

      {/* Program Cards Grid */}
      {visiblePrograms.length === 0 ? (
        <div className="bg-surfaceLight rounded-[22px] p-8 border border-neutralTone/20 text-center space-y-2">
          <p className="font-headline font-bold text-lg text-ink">
            No programs listed under {activeGroupMeta.tabLabel} yet.
          </p>
          <p className="text-sm text-muted">
            {isAuthenticated
              ? 'Click "+ Add Program" above to publish a program in this group.'
              : 'Explore our other tabs or contact us for a custom workshop.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visiblePrograms.map((program) => {
            const isSelected = selectedIds.includes(program.id);
            return (
              <article
                key={program.id}
                className={`bg-surfaceLight rounded-[22px] p-6 border transition flex flex-col justify-between gap-5 shadow-xs ${
                  isSelected ? 'border-secondary ring-2 ring-secondary/25' : 'border-neutralTone/20'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-surface text-xs font-semibold text-muted">
                      {program.targetAudience}
                    </span>
                    {isSelected ? (
                      <span className="px-2.5 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                        In Inquiry ✓
                      </span>
                    ) : null}
                  </div>

                  <h3 className="font-headline text-xl font-bold text-ink leading-snug">
                    {program.title}
                  </h3>

                  <p className="text-sm font-medium text-ink/85 leading-relaxed">
                    {program.summary}
                  </p>

                  <p className="text-xs sm:text-sm text-muted leading-relaxed">{program.details}</p>

                  {program.outcome ? (
                    <div className="rounded-2xl bg-canvas border border-neutralTone/20 px-3.5 py-2.5 text-xs text-muted">
                      <strong className="text-ink">Outcome:</strong> {program.outcome}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-neutralTone/15">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleProgram(program.id)}
                      className={`flex-1 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition ${
                        isSelected
                          ? 'bg-secondary-dark text-white hover:bg-secondary-dark/90'
                          : 'btn-secondary'
                      }`}
                    >
                      {isSelected ? 'Selected ✓' : 'Add to Inquiry'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInquireNowSingle(program.id)}
                      className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold"
                    >
                      Inquire Now
                    </button>
                  </div>

                  {isAuthenticated ? (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditProgram(program)}
                        className="btn-outlined min-h-[36px] px-3 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(program)}
                        className="min-h-[36px] px-3 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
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

      {/* Sticky Floating Inquiry Basket Bar */}
      {selectedPrograms.length > 0 ? (
        <aside
          aria-label="Program Inquiry Basket"
          className="sticky bottom-20 md:bottom-5 z-30 rounded-[22px] bg-ink text-canvas p-4 sm:p-5 shadow-xl border border-neutralTone/30 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-headline font-bold text-base">
                {selectedPrograms.length}{' '}
                {selectedPrograms.length === 1 ? 'Program Selected' : 'Programs Selected'} for
                Inquiry
              </p>
              <p className="text-xs text-canvas/75">
                You can browse across tabs — your selections stay saved while you shop.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="min-h-[42px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-canvas transition"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={openInquiryModal}
                className="btn-amber min-h-[44px] px-5 py-2 text-xs sm:text-sm font-bold"
              >
                Send Program Inquiry →
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {selectedPrograms.map((prog) => (
              <span
                key={prog.id}
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-white/12 text-xs font-medium text-canvas"
              >
                <span className="truncate max-w-[200px]">{prog.title}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds((prev) => removeProgramFromBasket(prev, prog.id))
                  }
                  aria-label={`Remove ${prog.title} from inquiry`}
                  className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center text-[11px]"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        </aside>
      ) : null}

      {/* Program Inquiry Modal */}
      <ModalDialog
        open={inquiryOpen}
        onClose={closeInquiryModal}
        title="Send a Program Inquiry"
        subtitle="Tell us about your school, family, or workplace — our team will reply with tailored options and scheduling."
        badge="Inquiry Only • No Payment"
        maxWidthClass="sm:max-w-xl"
      >
        {inquiryConfirmed ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-secondary-light border border-secondary/35 p-4 space-y-2">
              <p className="font-headline font-bold text-base text-secondary-dark">
                Thank you, {inquiryConfirmed.requesterName}!
              </p>
              <p className="text-sm text-ink">
                We received your inquiry for{' '}
                <strong>{inquiryConfirmed.selectedPrograms.length}</strong>{' '}
                {inquiryConfirmed.selectedPrograms.length === 1 ? 'program' : 'programs'}:
              </p>
              <ul className="list-disc pl-5 text-xs sm:text-sm text-ink space-y-0.5">
                {inquiryConfirmed.selectedPrograms.map((item) => (
                  <li key={item.programId}>{item.title}</li>
                ))}
              </ul>
              {inquiryConfirmed.emailStatus === 'failed' ? (
                <p className="text-xs text-tertiary-dark font-medium pt-1">
                  Your inquiry is safely saved for our team, though the confirmation email could not
                  be delivered immediately.
                </p>
              ) : (
                <p className="text-xs text-secondary-dark pt-1">
                  A copy of your inquiry has been sent to {inquiryConfirmed.email}.
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeInquiryModal}
                className="btn-primary min-h-[44px] px-6 text-sm font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        ) : selectedPrograms.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-muted leading-relaxed">
              Your inquiry basket is empty. Choose at least one program from the catalog by clicking{' '}
              <strong className="text-ink">Add to Inquiry</strong> or{' '}
              <strong className="text-ink">Inquire Now</strong>.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeInquiryModal}
                className="btn-primary min-h-[44px] px-5 text-sm font-semibold"
              >
                Browse Programs
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitInquiry} className="space-y-4">
            {inquiryError ? (
              <div
                role="alert"
                className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
              >
                {inquiryError}
              </div>
            ) : null}

            <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-3.5 space-y-2">
              <p className="text-xs font-bold text-ink">
                Selected Programs ({selectedPrograms.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedPrograms.map((prog) => (
                  <span
                    key={prog.id}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-semibold"
                  >
                    <span>{prog.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) => removeProgramFromBasket(prev, prog.id))
                      }
                      aria-label={`Remove ${prog.title}`}
                      className="w-5 h-5 rounded-full hover:bg-secondary/25 flex items-center justify-center text-[11px]"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-name" className="block text-xs font-bold text-ink mb-1">
                  Your Name *
                </label>
                <input
                  id="inq-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="inq-email" className="block text-xs font-bold text-ink mb-1">
                  Email Address *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="inq-phone" className="block text-xs font-bold text-ink mb-1">
                  Phone (Optional)
                </label>
                <input
                  id="inq-phone"
                  type="tel"
                  autoComplete="tel"
                  value={reqPhone}
                  onChange={(e) => setReqPhone(e.target.value)}
                  placeholder="+352 ..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="inq-org" className="block text-xs font-bold text-ink mb-1">
                  Organization / School
                </label>
                <input
                  id="inq-org"
                  type="text"
                  autoComplete="organization"
                  value={reqOrg}
                  onChange={(e) => setReqOrg(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="inq-size" className="block text-xs font-bold text-ink mb-1">
                  Group Size
                </label>
                <input
                  id="inq-size"
                  type="text"
                  value={reqGroupSize}
                  onChange={(e) => setReqGroupSize(e.target.value)}
                  placeholder="e.g. 20 kids"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="inq-message" className="block text-xs font-bold text-ink mb-1">
                Tell Us About Your Needs *
              </label>
              <textarea
                id="inq-message"
                rows={4}
                required
                maxLength={5000}
                value={reqMessage}
                onChange={(e) => setReqMessage(e.target.value)}
                placeholder="Preferred dates, languages (LU/FR/DE/EN), age group, or questions…"
                className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={inquiryBusy}
                onClick={closeInquiryModal}
                className="btn-secondary min-h-[46px] sm:min-h-[42px] px-5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={inquiryBusy}
                className="btn-primary min-h-[46px] sm:min-h-[42px] px-6 text-sm font-semibold"
              >
                {inquiryBusy ? 'Sending Inquiry…' : 'Send Program Inquiry'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Editor Program CRUD & Inquiries Inbox */}
      {isAuthenticated ? (
        <>
          <ModalDialog
            open={editorMode !== null}
            onClose={saveBusy ? () => undefined : () => setEditorMode(null)}
            title={editorMode === 'create' ? 'Add Program' : 'Edit Program'}
            subtitle="Publish or update a LetzBeWell program in the inquiry catalog."
            badge="Program Manager"
            maxWidthClass="sm:max-w-xl"
            dismissOnBackdrop={false}
          >
            <form onSubmit={handleSaveProgram} className="space-y-4">
              {saveError ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
                >
                  {saveError}
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Program Name *</label>
                  <input
                    type="text"
                    required
                    value={programForm.title}
                    onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Beneficiary Group *</label>
                  <select
                    value={programForm.beneficiaryGroup}
                    onChange={(e) =>
                      setProgramForm({
                        ...programForm,
                        beneficiaryGroup: e.target.value as BeneficiaryGroup,
                      })
                    }
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    {BENEFICIARY_GROUP_ORDER.map((gid) => (
                      <option key={gid} value={gid}>
                        {BENEFICIARY_GROUP_META[gid].tabLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Target Audience *</label>
                <input
                  type="text"
                  required
                  value={programForm.targetAudience}
                  onChange={(e) =>
                    setProgramForm({ ...programForm, targetAudience: e.target.value })
                  }
                  placeholder="e.g. Cycle 1 & Crèches (Ages 4–7)"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Short Summary *</label>
                <input
                  type="text"
                  required
                  value={programForm.summary}
                  onChange={(e) => setProgramForm({ ...programForm, summary: e.target.value })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Full Details *</label>
                <textarea
                  rows={3}
                  required
                  value={programForm.details}
                  onChange={(e) => setProgramForm({ ...programForm, details: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Key Outcome</label>
                <input
                  type="text"
                  value={programForm.outcome}
                  onChange={(e) => setProgramForm({ ...programForm, outcome: e.target.value })}
                  placeholder="Optional impact or delivery note"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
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

          {/* Inquiries Inbox Modal */}
          <ModalDialog
            open={inquiriesOpen}
            onClose={() => setInquiriesOpen(false)}
            title="Program Inquiries Inbox"
            subtitle="Submitted visitor inquiries with snapshotted program selections."
            badge="Staff Inbox"
            maxWidthClass="sm:max-w-2xl"
          >
            {inquiriesLoading ? (
              <p className="text-sm text-muted py-4">Loading inquiries…</p>
            ) : inquiries.length === 0 ? (
              <p className="text-sm text-muted py-4">No program inquiries submitted yet.</p>
            ) : (
              <ul className="space-y-3">
                {inquiries.map((inq) => {
                  const badge = getEmailStatusBadge(inq.emailStatus);
                  return (
                    <li
                      key={inq.id}
                      className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-headline font-bold text-sm text-ink">
                            {inq.requesterName}
                            {inq.organization ? (
                              <span className="font-sans font-medium text-muted">
                                {' '}
                                — {inq.organization}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-muted">
                            <a href={`mailto:${inq.email}`} className="hover:underline">
                              {inq.email}
                            </a>
                            {inq.phone ? ` • ${inq.phone}` : ''}
                            {inq.groupSize ? ` • Group: ${inq.groupSize}` : ''} •{' '}
                            {formatIsoDateShort(inq.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {inq.selectedPrograms.map((prog) => (
                          <span
                            key={prog.programId}
                            className="px-2.5 py-0.5 rounded-full bg-primary-light text-primary-dark text-xs font-semibold"
                          >
                            {prog.title}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs sm:text-sm text-ink/90 whitespace-pre-wrap leading-relaxed">
                        {inq.message}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </ModalDialog>

          <ConfirmDialog
            open={deleteTarget !== null}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDeleteProgram}
            title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Program?'}
            description="This will remove the program from the public catalog. Past visitor inquiries will still preserve the program title."
            confirmLabel="Delete Program"
            busy={deleteBusy}
          />
        </>
      ) : null}
    </div>
  );
}
