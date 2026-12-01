'use client';

import React, { useMemo, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import { formatFileSize, formatIsoDateShort } from '@/lib/formatters';
import type { ResourceDTO, ResourceType } from '@/modules/resources-showcase';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DocumentUploadField } from '@/components/ui/DocumentUploadField';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';

const RESOURCE_FILTERS: Array<{ id: 'all' | ResourceType; label: string }> = [
  { id: 'all', label: 'All Resources' },
  { id: 'article', label: 'Articles' },
  { id: 'file', label: 'Files & Toolkits' },
  { id: 'link', label: 'External Links' },
  { id: 'picture', label: 'Pictures' },
];

function resourceTypeBadge(type: ResourceType): { label: string; className: string } {
  switch (type) {
    case 'article':
      return { label: 'Article', className: 'bg-primary-light text-primary-dark' };
    case 'file':
      return { label: 'Downloadable File', className: 'bg-secondary-light text-secondary-dark' };
    case 'link':
      return { label: 'External Link', className: 'bg-surface text-ink' };
    case 'picture':
      return { label: 'Picture', className: 'bg-tertiary-light text-tertiary-dark' };
  }
}

interface ResourceFormState {
  type: ResourceType;
  title: string;
  summary: string;
  tag: string;
  badge: string;
  author: string;
  articleHtml: string;
  externalUrl: string;
  mediaAssetId: string;
  mediaUrl: string;
  originalFilename: string;
  fileSizeBytes: number | null;
  altText: string;
}

function emptyResourceForm(type: ResourceType = 'article'): ResourceFormState {
  return {
    type,
    title: '',
    summary: '',
    tag: 'Wellbeing',
    badge: '',
    author: '',
    articleHtml: '<p>Write your article here…</p>',
    externalUrl: 'https://',
    mediaAssetId: '',
    mediaUrl: '',
    originalFilename: '',
    fileSizeBytes: null,
    altText: '',
  };
}

export interface ResourcesPageClientProps {
  initialResources: ResourceDTO[];
}

export function ResourcesPageClient({ initialResources }: ResourcesPageClientProps) {
  const { isAuthenticated, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [resources, setResources] = useState<ResourceDTO[]>(initialResources);
  const [activeFilter, setActiveFilter] = useState<'all' | ResourceType>('all');

  // Reader & Lightbox modals
  const [readingArticle, setReadingArticle] = useState<ResourceDTO | null>(null);
  const [viewingPicture, setViewingPicture] = useState<ResourceDTO | null>(null);

  // Editor CRUD modals
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [form, setForm] = useState<ResourceFormState>(() => emptyResourceForm('article'));
  const [uploading, setUploading] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ResourceDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const visibleResources = useMemo(() => {
    if (activeFilter === 'all') return resources;
    return resources.filter((item) => item.type === activeFilter);
  }, [resources, activeFilter]);

  const refreshResources = async () => {
    const data = await apiRequest<{ items: ResourceDTO[] }>('/api/resources');
    setResources(data.items);
  };

  const openCreateResource = () => {
    const initialType: ResourceType = activeFilter === 'all' ? 'article' : activeFilter;
    setEditorMode('create');
    setEditingResourceId(null);
    setForm(emptyResourceForm(initialType));
    setUploading(false);
    setSaveError(null);
  };

  const openEditResource = (res: ResourceDTO) => {
    setEditorMode('edit');
    setEditingResourceId(res.id);
    setForm({
      type: res.type,
      title: res.title,
      summary: res.summary,
      tag: res.tag,
      badge: res.badge,
      author: res.author,
      articleHtml: res.articleHtml ?? '<p></p>',
      externalUrl: res.externalUrl ?? 'https://',
      mediaAssetId: res.mediaAssetId ?? '',
      mediaUrl: res.mediaUrl ?? '',
      originalFilename: res.originalFilename ?? '',
      fileSizeBytes: res.fileSizeBytes,
      altText: res.altText,
    });
    setUploading(false);
    setSaveError(null);
  };

  const handleSaveResource = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);

    if ((form.type === 'file' || form.type === 'picture') && !form.mediaAssetId) {
      setSaveError(
        form.type === 'file'
          ? 'Please upload a PDF or DOCX document first.'
          : 'Please upload an image first.'
      );
      return;
    }

    setSaveBusy(true);

    const common = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      tag: form.tag.trim() || 'Wellbeing',
      badge: form.badge.trim(),
      author: form.author.trim(),
      altText: form.altText.trim(),
    };

    const typeSpecific =
      form.type === 'article'
        ? { articleHtml: form.articleHtml }
        : form.type === 'link'
          ? { externalUrl: form.externalUrl.trim() }
          : { mediaAssetId: form.mediaAssetId };

    try {
      if (editorMode === 'create') {
        await apiRequest<{ resource: ResourceDTO }>('/api/resources', {
          method: 'POST',
          body: { type: form.type, ...common, ...typeSpecific },
        });
        showToast(`Published "${common.title}" live.`);
      } else if (editorMode === 'edit' && editingResourceId) {
        await apiRequest<{ resource: ResourceDTO }>(`/api/resources/${editingResourceId}`, {
          method: 'PATCH',
          body: { ...common, ...typeSpecific },
        });
        showToast(`Updated "${common.title}" live.`);
      }
      await refreshResources();
      setEditorMode(null);
      setEditingResourceId(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setEditorMode(null);
        handleSessionExpired();
      } else {
        setSaveError(err instanceof Error ? err.message : 'Could not save resource.');
      }
    } finally {
      setSaveBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/resources/${deleteTarget.id}`, { method: 'DELETE' });
      const title = deleteTarget.title;
      setResources((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(`Deleted "${title}".`, 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete resource.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 min-w-0">
      {/* Header */}
      <section className="bg-surface rounded-[22px] p-6 sm:p-10 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-primary-light text-primary-dark text-xs font-bold">
            Educational Resources Hub
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            Articles, Toolkits, Links &amp; Visual Guides
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Evidence-based reading, printable PDF guides, trusted Luxembourg helplines, and visual
            classroom anchors — free for families, educators, and workplaces.
          </p>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={openCreateResource}
            className="btn-primary min-h-[46px] px-5 py-2.5 text-sm font-semibold shrink-0 self-start lg:self-end"
          >
            + Add Resource
          </button>
        ) : null}
      </section>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter educational resources"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {RESOURCE_FILTERS.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(tab.id)}
              className={`shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                active
                  ? 'bg-ink text-canvas shadow-xs'
                  : 'bg-surface text-ink/85 hover:bg-surfaceLight border border-neutralTone/20'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Resource Cards Grid */}
      {visibleResources.length === 0 ? (
        <div className="bg-surfaceLight rounded-[22px] p-8 sm:p-12 border border-neutralTone/20 text-center space-y-3">
          <h2 className="font-headline text-xl font-bold text-ink">
            No resources in this format yet
          </h2>
          <p className="text-sm text-muted">
            {isAuthenticated
              ? 'Click "+ Add Resource" above to upload a file, picture, article, or link.'
              : 'Try viewing all resource formats to explore our full library.'}
          </p>
          {activeFilter !== 'all' ? (
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="btn-secondary min-h-[42px] px-5 text-sm font-semibold"
            >
              Show All Resources
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleResources.map((item) => {
            const typeBadge = resourceTypeBadge(item.type);
            const sizeLabel = formatFileSize(item.fileSizeBytes);
            return (
              <article
                key={item.id}
                className="bg-surfaceLight rounded-[22px] overflow-hidden border border-neutralTone/20 shadow-xs flex flex-col justify-between"
              >
                {item.type === 'picture' && item.mediaUrl ? (
                  <button
                    type="button"
                    onClick={() => setViewingPicture(item)}
                    className="block w-full aspect-[16/10] bg-surface overflow-hidden text-left group"
                    aria-label={`Open full picture: ${item.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.mediaUrl}
                      alt={item.altText || item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ) : null}

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${typeBadge.className}`}
                      >
                        {item.badge || typeBadge.label}
                        {item.type === 'file' && sizeLabel ? ` • ${sizeLabel}` : ''}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-canvas border border-neutralTone/20 text-xs font-semibold text-muted">
                        {item.tag}
                      </span>
                    </div>

                    <h2 className="font-headline text-lg sm:text-xl font-bold text-ink leading-snug">
                      {item.title}
                    </h2>

                    {item.author ? (
                      <p className="text-xs font-semibold text-muted">
                        By {item.author} • {formatIsoDateShort(item.publishedAt)}
                      </p>
                    ) : null}

                    <p className="text-sm text-muted leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-neutralTone/15">
                    {item.type === 'article' ? (
                      <button
                        type="button"
                        onClick={() => setReadingArticle(item)}
                        className="btn-primary w-full min-h-[44px] px-4 py-2 text-sm font-semibold"
                      >
                        Read Full Article
                      </button>
                    ) : null}

                    {item.type === 'file' && item.downloadUrl ? (
                      <a
                        href={item.downloadUrl}
                        download={item.originalFilename ?? undefined}
                        className="btn-primary w-full min-h-[44px] px-4 py-2 text-sm font-semibold inline-flex items-center justify-center"
                      >
                        Download {item.originalFilename ? 'File' : 'Toolkit'} ↓
                      </a>
                    ) : null}

                    {item.type === 'link' && item.externalUrl ? (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary w-full min-h-[44px] px-4 py-2 text-sm font-semibold inline-flex items-center justify-center"
                      >
                        Visit External Resource ↗
                      </a>
                    ) : null}

                    {item.type === 'picture' && item.mediaUrl ? (
                      <button
                        type="button"
                        onClick={() => setViewingPicture(item)}
                        className="btn-secondary w-full min-h-[44px] px-4 py-2 text-sm font-semibold"
                      >
                        View Full Picture
                      </button>
                    ) : null}

                    {isAuthenticated ? (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditResource(item)}
                          className="btn-outlined min-h-[36px] px-3 text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="min-h-[36px] px-3 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
                        >
                          Delete
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Article Reader Modal */}
      <ModalDialog
        open={readingArticle !== null}
        onClose={() => setReadingArticle(null)}
        title={readingArticle?.title ?? 'Article'}
        subtitle={
          readingArticle
            ? `${readingArticle.author ? `By ${readingArticle.author} • ` : ''}${formatIsoDateShort(readingArticle.publishedAt)}`
            : undefined
        }
        badge={readingArticle?.tag ?? 'Article'}
        maxWidthClass="sm:max-w-2xl"
      >
        {readingArticle?.articleHtml ? (
          <div className="space-y-5">
            <div
              className="cms-prose text-sm sm:text-base text-ink/90"
              dangerouslySetInnerHTML={{ __html: readingArticle.articleHtml }}
            />
            <div className="flex justify-end pt-3 border-t border-neutralTone/20">
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="btn-secondary min-h-[42px] px-5 text-sm font-semibold"
              >
                Close Reader
              </button>
            </div>
          </div>
        ) : null}
      </ModalDialog>

      {/* Picture Lightbox Modal */}
      <ModalDialog
        open={viewingPicture !== null}
        onClose={() => setViewingPicture(null)}
        title={viewingPicture?.title ?? 'Picture'}
        subtitle={viewingPicture?.summary}
        badge={viewingPicture?.tag ?? 'Picture'}
        maxWidthClass="sm:max-w-3xl"
      >
        {viewingPicture?.mediaUrl ? (
          <div className="space-y-4">
            <div className="rounded-2xl overflow-hidden bg-canvas border border-neutralTone/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewingPicture.mediaUrl}
                alt={viewingPicture.altText || viewingPicture.title}
                className="w-full max-h-[65dvh] object-contain mx-auto"
              />
            </div>
            {viewingPicture.altText ? (
              <p className="text-xs text-muted">{viewingPicture.altText}</p>
            ) : null}
            <div className="flex justify-end gap-2">
              {viewingPicture.downloadUrl ? (
                <a
                  href={viewingPicture.downloadUrl}
                  download={viewingPicture.originalFilename ?? undefined}
                  className="btn-secondary min-h-[42px] px-4 text-xs sm:text-sm font-semibold inline-flex items-center"
                >
                  Download Image ↓
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => setViewingPicture(null)}
                className="btn-primary min-h-[42px] px-5 text-xs sm:text-sm font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </ModalDialog>

      {/* Editor Add / Edit Resource Modal */}
      {isAuthenticated ? (
        <>
          <ModalDialog
            open={editorMode !== null}
            onClose={saveBusy ? () => undefined : () => setEditorMode(null)}
            title={editorMode === 'create' ? 'Add Educational Resource' : 'Edit Resource'}
            subtitle="Publish articles, PDF/DOCX downloads, external links, or educational pictures live."
            badge="Resources Manager"
            maxWidthClass="sm:max-w-2xl"
            dismissOnBackdrop={false}
          >
            <form onSubmit={handleSaveResource} className="space-y-4">
              {saveError ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
                >
                  {saveError}
                </div>
              ) : null}

              {editorMode === 'create' ? (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Resource Format *</label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({
                        ...emptyResourceForm(e.target.value as ResourceType),
                        title: form.title,
                        summary: form.summary,
                        tag: form.tag,
                      })
                    }
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    <option value="article">Article (Readable on website)</option>
                    <option value="file">Downloadable File (PDF or DOCX)</option>
                    <option value="link">Curated External Link</option>
                    <option value="picture">Educational Picture / Poster</option>
                  </select>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Topic Tag *</label>
                  <input
                    type="text"
                    required
                    value={form.tag}
                    onChange={(e) => setForm({ ...form, tag: e.target.value })}
                    placeholder="e.g. Child Development"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Badge Label</label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="e.g. PDF Toolkit or 5 min read"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Short Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              {form.type === 'article' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">Author</label>
                    <input
                      type="text"
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      placeholder="e.g. Claire Meyers-Schmit"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                    />
                  </div>
                  <RichTextEditor
                    label="Article Content *"
                    value={form.articleHtml}
                    onChange={(html) => setForm({ ...form, articleHtml: html })}
                  />
                </>
              ) : null}

              {form.type === 'link' ? (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    External Web Address (https://) *
                  </label>
                  <input
                    type="url"
                    required
                    value={form.externalUrl}
                    onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                    placeholder="https://www.kjt.lu"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              ) : null}

              {form.type === 'file' ? (
                <DocumentUploadField
                  currentFilename={form.originalFilename}
                  currentSizeBytes={form.fileSizeBytes}
                  onUploadingChange={setUploading}
                  onSessionExpired={() => {
                    setEditorMode(null);
                    handleSessionExpired();
                  }}
                  onChange={(uploaded) =>
                    setForm({
                      ...form,
                      mediaAssetId: uploaded.mediaId,
                      originalFilename: uploaded.filename,
                      fileSizeBytes: uploaded.sizeBytes,
                    })
                  }
                />
              ) : null}

              {form.type === 'picture' ? (
                <div className="space-y-3">
                  <ImageUploadField
                    label="Educational Picture *"
                    valueUrl={form.mediaUrl}
                    altText={form.altText}
                    onUploadingChange={setUploading}
                    onSessionExpired={() => {
                      setEditorMode(null);
                      handleSessionExpired();
                    }}
                    onChange={(uploaded) =>
                      setForm({
                        ...form,
                        mediaAssetId: uploaded.mediaId ?? form.mediaAssetId,
                        mediaUrl: uploaded.url,
                        altText: form.altText || uploaded.alt || '',
                      })
                    }
                  />
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1">
                      Image Description (Alt Text)
                    </label>
                    <input
                      type="text"
                      value={form.altText}
                      onChange={(e) => setForm({ ...form, altText: e.target.value })}
                      placeholder="Describe what is shown in the visual guide"
                      className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                    />
                  </div>
                </div>
              ) : null}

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
                  disabled={saveBusy || uploading}
                  className="btn-primary min-h-[44px] px-6 text-sm font-semibold"
                >
                  {uploading ? 'Uploading…' : saveBusy ? 'Saving Live…' : 'Save Live'}
                </button>
              </div>
            </form>
          </ModalDialog>

          <ConfirmDialog
            open={deleteTarget !== null}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
            title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Resource?'}
            description="This resource will be permanently removed from the Educational Resources Hub."
            confirmLabel="Delete Resource"
            busy={deleteBusy}
          />
        </>
      ) : null}
    </div>
  );
}
