'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { PageSummaryDTO } from '@/modules/page-cms';
import { slugifyTitle } from '@/modules/page-cms/domain/slug';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';

export function PageManagerModal() {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const { showToast } = useToast();
  const {
    isAuthenticated,
    pageManagerOpen,
    closePageManager,
    refreshNavPages,
    handleSessionExpired,
  } = useEditorAuth();

  const [pages, setPages] = useState<PageSummaryDTO[]>([]);
  const [loading, setLoading] = useState(false);

  // Create page state
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [newShowInNav, setNewShowInNav] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);

  // Edit settings state
  const [editingPage, setEditingPage] = useState<PageSummaryDTO | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editShowInNav, setEditShowInNav] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [editBusy, setEditBusy] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<PageSummaryDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ items: PageSummaryDTO[] }>('/api/pages');
      setPages(data.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not load pages.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [handleSessionExpired, showToast]);

  useEffect(() => {
    if (pageManagerOpen && isAuthenticated) {
      void loadPages();
    }
  }, [pageManagerOpen, isAuthenticated, loadPages]);

  const effectivePreviewSlug = slugTouched ? newSlug : slugifyTitle(newTitle);

  const handleCreatePage = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateError(null);
    setCreateBusy(true);
    try {
      const created = await apiRequest<{ page: PageSummaryDTO }>('/api/pages', {
        method: 'POST',
        body: {
          title: newTitle.trim(),
          slug: effectivePreviewSlug.trim(),
          showInNav: newShowInNav,
        },
      });
      await refreshNavPages();
      setNewTitle('');
      setNewSlug('');
      setSlugTouched(false);
      setNewShowInNav(true);
      setCreating(false);
      closePageManager();
      showToast(`Created page "${created.page.title}". Ready to add sections!`);
      router.push(`/${created.page.slug}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleSessionExpired();
      } else {
        setCreateError(err instanceof Error ? err.message : 'Could not create page.');
      }
    } finally {
      setCreateBusy(false);
    }
  };

  const startEditingPage = (page: PageSummaryDTO) => {
    setEditingPage(page);
    setEditTitle(page.title);
    setEditSlug(page.slug);
    setEditShowInNav(page.showInNav);
    setEditError(null);
    setCreating(false);
  };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingPage) return;
    setEditError(null);
    setEditBusy(true);
    try {
      const result = await apiRequest<{ page: PageSummaryDTO }>(`/api/pages/${editingPage.id}`, {
        method: 'PATCH',
        body: {
          title: editTitle.trim(),
          slug: editingPage.isSystemPage ? editingPage.slug : editSlug.trim(),
          showInNav: editShowInNav,
        },
      });
      await loadPages();
      await refreshNavPages();
      showToast(`Updated "${result.page.title}" live.`);
      const previousPath = editingPage.slug === 'home' ? '/' : `/${editingPage.slug}`;
      const nextPath = result.page.slug === 'home' ? '/' : `/${result.page.slug}`;
      setEditingPage(null);
      if (pathname === previousPath && previousPath !== nextPath) {
        router.push(nextPath);
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleSessionExpired();
      } else {
        setEditError(err instanceof Error ? err.message : 'Could not update page.');
      }
    } finally {
      setEditBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/pages/${deleteTarget.id}`, { method: 'DELETE' });
      const deletedSlug = deleteTarget.slug;
      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      await loadPages();
      await refreshNavPages();
      showToast(`Deleted page "${deletedTitle}".`, 'info');
      if (pathname === `/${deletedSlug}`) {
        closePageManager();
        router.push('/');
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete page.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <ModalDialog
        open={pageManagerOpen}
        onClose={closePageManager}
        title="Manage Website Pages"
        subtitle="Create new pages, update menu names, or remove pages you no longer need. All changes go live immediately."
        badge="Page Manager"
        maxWidthClass="sm:max-w-2xl"
      >
        <div className="space-y-5">
          {/* Create New Page Toggle / Form */}
          {!creating ? (
            <div className="flex items-center justify-between gap-3 bg-primary-light/70 border border-primary/35 rounded-2xl p-4">
              <div>
                <p className="font-headline font-bold text-sm text-ink">Need a new page?</p>
                <p className="text-xs text-muted">
                  Add a new page like Volunteer, Partners, or Annual Report in seconds.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreating(true);
                  setEditingPage(null);
                  setCreateError(null);
                }}
                className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold shrink-0"
              >
                + New Page
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleCreatePage}
              className="rounded-2xl bg-canvas border border-primary/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-bold text-base text-ink">Create a New Page</h2>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="text-xs font-semibold text-muted hover:text-ink"
                >
                  Cancel
                </button>
              </div>

              {createError ? (
                <div
                  role="alert"
                  className="rounded-xl bg-tertiary-light border border-tertiary/40 px-3.5 py-2.5 text-xs font-semibold text-tertiary-dark"
                >
                  {createError}
                </div>
              ) : null}

              <div>
                <label htmlFor="new-page-name" className="block text-xs font-bold text-ink mb-1">
                  Page Name *
                </label>
                <input
                  id="new-page-name"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Volunteer With Us"
                  className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-surfaceLight border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                />
              </div>

              <div>
                <label htmlFor="new-page-slug" className="block text-xs font-bold text-ink mb-1">
                  Web Address *
                </label>
                <div className="flex items-center rounded-2xl bg-surfaceLight border border-neutralTone/35 overflow-hidden focus-within:border-primary-dark">
                  <span className="pl-4 pr-1 text-xs font-semibold text-muted select-none">
                    letzbewell.lu/
                  </span>
                  <input
                    id="new-page-slug"
                    type="text"
                    required
                    value={effectivePreviewSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setNewSlug(e.target.value.toLowerCase());
                    }}
                    placeholder="volunteer-with-us"
                    className="flex-1 min-h-[46px] pr-4 py-2 bg-transparent text-sm text-ink focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-muted mt-1">
                  Use lowercase letters, numbers, and hyphens (automatically generated from Page
                  Name).
                </p>
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={newShowInNav}
                  onChange={(e) => setNewShowInNav(e.target.checked)}
                  className="w-4 h-4 accent-[#4B3602]"
                />
                <span className="text-sm font-medium text-ink">Show in Top Menu</span>
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="btn-secondary min-h-[42px] px-4 text-xs sm:text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createBusy || !newTitle.trim() || !effectivePreviewSlug.trim()}
                  className="btn-primary min-h-[42px] px-5 text-xs sm:text-sm font-semibold"
                >
                  {createBusy ? 'Creating…' : 'Create & Open Page'}
                </button>
              </div>
            </form>
          )}

          {/* Edit Page Settings Panel */}
          {editingPage ? (
            <form
              onSubmit={handleSaveEdit}
              className="rounded-2xl bg-secondary-light/60 border border-secondary/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-bold text-base text-ink">
                  Page Settings: {editingPage.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="text-xs font-semibold text-muted hover:text-ink"
                >
                  Close
                </button>
              </div>

              {editError ? (
                <div
                  role="alert"
                  className="rounded-xl bg-tertiary-light border border-tertiary/40 px-3.5 py-2.5 text-xs font-semibold text-tertiary-dark"
                >
                  {editError}
                </div>
              ) : null}

              <div>
                <label htmlFor="edit-page-name" className="block text-xs font-bold text-ink mb-1">
                  Page Name *
                </label>
                <input
                  id="edit-page-name"
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-surfaceLight border border-neutralTone/35 text-sm text-ink focus:outline-none focus:border-primary-dark"
                />
              </div>

              {!editingPage.isSystemPage ? (
                <div>
                  <label htmlFor="edit-page-slug" className="block text-xs font-bold text-ink mb-1">
                    Web Address *
                  </label>
                  <div className="flex items-center rounded-2xl bg-surfaceLight border border-neutralTone/35 overflow-hidden">
                    <span className="pl-4 pr-1 text-xs font-semibold text-muted select-none">
                      letzbewell.lu/
                    </span>
                    <input
                      id="edit-page-slug"
                      type="text"
                      required
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value.toLowerCase())}
                      className="flex-1 min-h-[46px] pr-4 py-2 bg-transparent text-sm text-ink focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  The Home page web address (<code>/</code>) is fixed so visitors can always find
                  your site.
                </p>
              )}

              <label className="flex items-center gap-3 cursor-pointer select-none min-h-[40px]">
                <input
                  type="checkbox"
                  checked={editShowInNav}
                  onChange={(e) => setEditShowInNav(e.target.checked)}
                  className="w-4 h-4 accent-[#4B3602]"
                />
                <span className="text-sm font-medium text-ink">Show in Top Menu</span>
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="btn-secondary min-h-[42px] px-4 text-xs sm:text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="btn-primary min-h-[42px] px-5 text-xs sm:text-sm font-semibold"
                >
                  {editBusy ? 'Saving…' : 'Save Live'}
                </button>
              </div>
            </form>
          ) : null}

          {/* Existing Pages List */}
          <div className="space-y-2.5">
            <h2 className="font-headline font-bold text-sm text-ink">All Editable Pages</h2>
            {loading ? (
              <p className="text-sm text-muted py-4">Loading pages…</p>
            ) : (
              <ul className="space-y-2">
                {pages.map((page) => {
                  const href = page.slug === 'home' ? '/' : `/${page.slug}`;
                  return (
                    <li
                      key={page.id}
                      className="rounded-2xl bg-canvas border border-neutralTone/25 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={href}
                            onClick={closePageManager}
                            className="font-headline font-bold text-sm sm:text-base text-ink hover:underline"
                          >
                            {page.title}
                          </Link>
                          {page.isSystemPage ? (
                            <span className="px-2 py-0.5 rounded-full bg-primary-light text-primary-dark text-[11px] font-bold">
                              Home Page
                            </span>
                          ) : null}
                          <span className="px-2 py-0.5 rounded-full bg-surface text-muted text-[11px] font-medium">
                            {page.showInNav ? 'In Top Menu' : 'Hidden from Menu'}
                          </span>
                        </div>
                        <p className="text-xs text-muted">
                          {href} • {page.sectionCount}{' '}
                          {page.sectionCount === 1 ? 'section' : 'sections'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          href={href}
                          onClick={closePageManager}
                          className="btn-secondary min-h-[38px] px-3.5 text-xs font-semibold inline-flex items-center"
                        >
                          Open
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEditingPage(page)}
                          className="btn-outlined min-h-[38px] px-3.5 text-xs font-semibold"
                        >
                          Settings
                        </button>
                        {page.isSystemPage ? (
                          <button
                            type="button"
                            disabled
                            title="The Home page cannot be deleted — open it to edit its sections instead."
                            className="btn-outlined min-h-[38px] px-3.5 text-xs font-semibold opacity-45 cursor-not-allowed"
                          >
                            Protected
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(page)}
                            className="min-h-[38px] px-3.5 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Page?'}
        description={
          deleteTarget
            ? `This will permanently remove the "${deleteTarget.title}" page (/${deleteTarget.slug}) and all ${deleteTarget.sectionCount} of its sections from the live website.`
            : ''
        }
        confirmLabel="Delete Page"
        busy={deleteBusy}
      />
    </>
  );
}
