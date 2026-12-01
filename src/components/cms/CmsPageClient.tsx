'use client';

import React, { useEffect, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  BlockContent,
  PageSection,
  PageWithSectionsDTO,
  SectionBlockType,
} from '@/modules/page-cms';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';
import { AddSectionPickerModal } from './AddSectionPickerModal';
import { createDefaultBlockContent, getBlockTypeLabel } from './block-defaults';
import { SectionEditorModal } from './SectionEditorModal';
import { SectionRenderer } from './SectionRenderer';

export interface CmsPageClientProps {
  initialPage: PageWithSectionsDTO;
}

interface EditorModalState {
  mode: 'create' | 'edit';
  blockType: SectionBlockType;
  sectionId?: string;
  insertIndex?: number;
  initialContent: BlockContent;
}

export function CmsPageClient({ initialPage }: CmsPageClientProps) {
  const { isAuthenticated, openPageManager, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [page, setPage] = useState<PageWithSectionsDTO>(initialPage);
  const [pickerInsertIndex, setPickerInsertIndex] = useState<number | null>(null);
  const [editorModal, setEditorModal] = useState<EditorModalState | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PageSection | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    setPage(initialPage);
  }, [initialPage]);

  const openPickerAt = (index: number) => {
    setPickerInsertIndex(index);
  };

  const handleSelectBlockType = (blockType: SectionBlockType) => {
    const insertIndex = pickerInsertIndex ?? page.sections.length;
    setPickerInsertIndex(null);
    setSaveError(null);
    setEditorModal({
      mode: 'create',
      blockType,
      insertIndex,
      initialContent: createDefaultBlockContent(blockType),
    });
  };

  const openEditSection = (section: PageSection) => {
    setSaveError(null);
    setEditorModal({
      mode: 'edit',
      blockType: section.blockType,
      sectionId: section.id,
      initialContent: section.content,
    });
  };

  const handleSaveSection = async (content: BlockContent) => {
    if (!editorModal) return;
    setSaving(true);
    setSaveError(null);

    try {
      if (editorModal.mode === 'create') {
        const insertIndex = editorModal.insertIndex ?? page.sections.length;
        const insertAfterSectionId =
          insertIndex > 0 ? page.sections[insertIndex - 1]?.id : undefined;

        const res = await apiRequest<{ section: PageSection }>(
          `/api/pages/${page.id}/sections`,
          {
            method: 'POST',
            body: {
              blockType: editorModal.blockType,
              content,
              ...(insertAfterSectionId ? { insertAfterSectionId } : {}),
            },
          }
        );

        const nextSections = [...page.sections];
        const insertAt = Math.min(Math.max(insertIndex, 0), nextSections.length);
        nextSections.splice(insertAt, 0, res.section);
        setPage({
          ...page,
          sections: nextSections.map((s, idx) => ({ ...s, sortOrder: idx })),
        });
        setEditorModal(null);
        showToast(`Added ${getBlockTypeLabel(editorModal.blockType)} live.`);
      } else if (editorModal.sectionId) {
        const res = await apiRequest<{ section: PageSection }>(
          `/api/sections/${editorModal.sectionId}`,
          {
            method: 'PATCH',
            body: { content },
          }
        );

        setPage({
          ...page,
          sections: page.sections.map((s) => (s.id === res.section.id ? res.section : s)),
        });
        setEditorModal(null);
        showToast('Section updated live.');
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setEditorModal(null);
        handleSessionExpired();
      } else {
        setSaveError(err instanceof Error ? err.message : 'Could not save section.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleMoveSection = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= page.sections.length) return;

    const current = page.sections[index];
    if (!current) return;

    const reordered = [...page.sections];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);

    setReorderingId(current.id);
    try {
      const res = await apiRequest<{ sections: PageSection[] }>(
        `/api/pages/${page.id}/sections/reorder`,
        {
          method: 'PUT',
          body: { orderedSectionIds: reordered.map((s) => s.id) },
        }
      );
      setPage({ ...page, sections: res.sections });
      showToast('Section order updated live.', 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not move section.', 'error');
      }
    } finally {
      setReorderingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/sections/${deleteTarget.id}`, { method: 'DELETE' });
      const remaining = page.sections
        .filter((s) => s.id !== deleteTarget.id)
        .map((s, idx) => ({ ...s, sortOrder: idx }));
      setPage({ ...page, sections: remaining });
      setDeleteTarget(null);
      showToast('Section deleted.', 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete section.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-12 min-w-0">
      {/* Subtle inline Editor page bar — ONLY rendered when authenticated */}
      {isAuthenticated ? (
        <div className="rounded-2xl bg-surfaceLight border border-secondary/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-secondary-dark">
              Editing Page
            </p>
            <p className="font-headline font-bold text-base sm:text-lg text-ink truncate">
              {page.title}{' '}
              <span className="text-xs font-normal text-muted">
                ({page.slug === 'home' ? '/' : `/${page.slug}`})
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPickerAt(page.sections.length)}
              className="btn-primary min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold"
            >
              + Add Section
            </button>
            <button
              type="button"
              onClick={openPageManager}
              className="btn-outlined min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold"
            >
              Manage Pages
            </button>
          </div>
        </div>
      ) : null}

      {/* Empty page state */}
      {page.sections.length === 0 ? (
        <div className="bg-surface rounded-[22px] p-8 sm:p-14 border border-neutralTone/20 text-center space-y-4">
          <h1 className="font-headline text-2xl sm:text-4xl font-bold text-ink">{page.title}</h1>
          <p className="text-sm sm:text-base text-muted max-w-xl mx-auto">
            {isAuthenticated
              ? 'This page does not have any sections yet. Add your first section to publish content live right away.'
              : 'Content for this page is coming soon.'}
          </p>
          {isAuthenticated ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => openPickerAt(0)}
                className="btn-primary min-h-[48px] px-6 py-3 text-sm font-semibold"
              >
                + Add First Section
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="space-y-8 sm:space-y-12">
          {page.sections.map((section, index) => (
            <div key={section.id} className="space-y-3">
              {isAuthenticated ? (
                <div className="rounded-3xl border-2 border-dashed border-secondary/35 bg-secondary-light/20 p-2 sm:p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-secondary-dark">
                      <span className="w-2 h-2 rounded-full bg-secondary" aria-hidden="true" />
                      {getBlockTypeLabel(section.blockType)}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditSection(section)}
                        className="btn-primary min-h-[38px] px-3.5 text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={index === 0 || reorderingId !== null}
                        onClick={() => void handleMoveSection(index, -1)}
                        className="btn-secondary min-h-[38px] px-3 text-xs font-semibold"
                        aria-label={`Move ${getBlockTypeLabel(section.blockType)} up`}
                      >
                        Move Up
                      </button>
                      <button
                        type="button"
                        disabled={index === page.sections.length - 1 || reorderingId !== null}
                        onClick={() => void handleMoveSection(index, 1)}
                        className="btn-secondary min-h-[38px] px-3 text-xs font-semibold"
                        aria-label={`Move ${getBlockTypeLabel(section.blockType)} down`}
                      >
                        Move Down
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(section)}
                        className="min-h-[38px] px-3 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <SectionRenderer section={section} />
                </div>
              ) : (
                <SectionRenderer section={section} />
              )}

              {isAuthenticated ? (
                <div className="flex items-center justify-center py-1">
                  <button
                    type="button"
                    onClick={() => openPickerAt(index + 1)}
                    className="min-h-[40px] px-4 py-1.5 rounded-full border border-dashed border-neutralTone/55 bg-surfaceLight/80 hover:bg-primary-light hover:border-primary-dark text-xs font-semibold text-muted hover:text-primary-dark transition"
                  >
                    + Add Section Here
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {isAuthenticated ? (
        <>
          <AddSectionPickerModal
            open={pickerInsertIndex !== null}
            onClose={() => setPickerInsertIndex(null)}
            onSelect={handleSelectBlockType}
          />

          {editorModal ? (
            <SectionEditorModal
              open
              mode={editorModal.mode}
              blockType={editorModal.blockType}
              initialContent={editorModal.initialContent}
              saving={saving}
              error={saveError}
              onClose={() => setEditorModal(null)}
              onSave={handleSaveSection}
              onSessionExpired={() => {
                setEditorModal(null);
                handleSessionExpired();
              }}
            />
          ) : null}

          <ConfirmDialog
            open={deleteTarget !== null}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
            title="Delete this section?"
            description={
              deleteTarget
                ? `This will permanently remove this ${getBlockTypeLabel(deleteTarget.blockType)} section from "${page.title}".`
                : ''
            }
            confirmLabel="Delete Section"
            busy={deleteBusy}
          />
        </>
      ) : null}
    </div>
  );
}
