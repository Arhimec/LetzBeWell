'use client';

import React, { useMemo, useState } from 'react';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  ProjectDetailDTO,
  ProjectPhotoDTO,
  ProjectStatus,
  ProjectSummaryDTO,
  ProjectTheme,
} from '@/modules/resources-showcase';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ImageUploadField } from '@/components/ui/ImageUploadField';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { useToast } from '@/components/ui/ToastProvider';
import { useEditorAuth } from '@/components/shell/EditorAuthProvider';
import { ThemeArtwork } from './ThemeArtwork';

const STATUS_FILTERS: Array<{ id: 'all' | ProjectStatus; label: string }> = [
  { id: 'all', label: 'All Projects' },
  { id: 'present', label: 'Present Initiatives' },
  { id: 'past', label: 'Past Highlights' },
  { id: 'future', label: 'Upcoming / Future' },
];

function statusBadge(status: ProjectStatus): { label: string; className: string } {
  switch (status) {
    case 'present':
      return { label: 'Active • Present', className: 'bg-secondary-light text-secondary-dark' };
    case 'past':
      return { label: 'Completed • Past', className: 'bg-surface text-muted' };
    case 'future':
      return { label: 'Upcoming • Future', className: 'bg-primary-light text-primary-dark' };
  }
}

interface ProjectFormState {
  title: string;
  status: ProjectStatus;
  beneficiary: string;
  location: string;
  dateLabel: string;
  summary: string;
  impact: string;
  presetTheme: ProjectTheme;
  coverMediaId: string | null;
  coverUrl: string;
}

function emptyProjectForm(): ProjectFormState {
  return {
    title: '',
    status: 'present',
    beneficiary: 'Kids',
    location: 'Luxembourg',
    dateLabel: '2026 – Present',
    summary: '',
    impact: '',
    presetTheme: 'amber',
    coverMediaId: null,
    coverUrl: '',
  };
}

export interface ProjectsPageClientProps {
  initialProjects: ProjectSummaryDTO[];
}

export function ProjectsPageClient({ initialProjects }: ProjectsPageClientProps) {
  const { isAuthenticated, handleSessionExpired } = useEditorAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<ProjectSummaryDTO[]>(initialProjects);
  const [activeStatus, setActiveStatus] = useState<'all' | ProjectStatus>('all');

  // Detail & Gallery modal state
  const [detailProject, setDetailProject] = useState<ProjectDetailDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoDeleteTarget, setPhotoDeleteTarget] = useState<ProjectPhotoDTO | null>(null);
  const [photoDeleteBusy, setPhotoDeleteBusy] = useState(false);

  // Editor Create/Edit Project modal state
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectFormState>(emptyProjectForm);
  const [coverUploading, setCoverUploading] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ProjectSummaryDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const visibleProjects = useMemo(() => {
    if (activeStatus === 'all') return projects;
    return projects.filter((p) => p.status === activeStatus);
  }, [projects, activeStatus]);

  const refreshProjects = async () => {
    const data = await apiRequest<{ items: ProjectSummaryDTO[] }>('/api/projects');
    setProjects(data.items);
  };

  const openProjectDetail = async (projectId: string) => {
    setDetailLoading(true);
    setActivePhotoIndex(0);
    setNewPhotoCaption('');
    try {
      const data = await apiRequest<{ project: ProjectDetailDTO }>(`/api/projects/${projectId}`);
      setDetailProject(data.project);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load project details.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const openCreateProject = () => {
    setEditorMode('create');
    setEditingProjectId(null);
    setForm(emptyProjectForm());
    setCoverUploading(false);
    setSaveError(null);
  };

  const openEditProject = (proj: ProjectSummaryDTO) => {
    setEditorMode('edit');
    setEditingProjectId(proj.id);
    setForm({
      title: proj.title,
      status: proj.status,
      beneficiary: proj.beneficiary,
      location: proj.location,
      dateLabel: proj.dateLabel,
      summary: proj.summary,
      impact: proj.impact,
      presetTheme: proj.presetTheme,
      coverMediaId: proj.coverMediaId,
      coverUrl: proj.coverUrl ?? '',
    });
    setCoverUploading(false);
    setSaveError(null);
  };

  const handleSaveProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaveError(null);
    setSaveBusy(true);

    const payload = {
      title: form.title.trim(),
      status: form.status,
      beneficiary: form.beneficiary.trim(),
      location: form.location.trim(),
      dateLabel: form.dateLabel.trim(),
      summary: form.summary.trim(),
      impact: form.impact.trim(),
      presetTheme: form.presetTheme,
      coverMediaId: form.coverMediaId,
    };

    try {
      if (editorMode === 'create') {
        await apiRequest<{ project: ProjectDetailDTO }>('/api/projects', {
          method: 'POST',
          body: payload,
        });
        showToast(`Created project "${payload.title}" live.`);
      } else if (editorMode === 'edit' && editingProjectId) {
        const res = await apiRequest<{ project: ProjectDetailDTO }>(
          `/api/projects/${editingProjectId}`,
          {
            method: 'PATCH',
            body: payload,
          }
        );
        if (detailProject?.id === res.project.id) {
          setDetailProject(res.project);
        }
        showToast(`Updated project "${payload.title}" live.`);
      }
      await refreshProjects();
      setEditorMode(null);
      setEditingProjectId(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setEditorMode(null);
        handleSessionExpired();
      } else {
        setSaveError(err instanceof Error ? err.message : 'Could not save project.');
      }
    } finally {
      setSaveBusy(false);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await apiRequest<void>(`/api/projects/${deleteTarget.id}`, { method: 'DELETE' });
      const title = deleteTarget.title;
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (detailProject?.id === deleteTarget.id) {
        setDetailProject(null);
      }
      setDeleteTarget(null);
      showToast(`Deleted project "${title}".`, 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDeleteTarget(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete project.', 'error');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleAttachGalleryPhoto = async (mediaId: string) => {
    if (!detailProject) return;
    try {
      const result = await apiRequest<{ photo: ProjectPhotoDTO; project: ProjectDetailDTO }>(
        `/api/projects/${detailProject.id}/photos`,
        {
          method: 'POST',
          body: {
            mediaAssetId: mediaId,
            caption: newPhotoCaption.trim(),
            setAsCover: detailProject.coverMediaId === null,
          },
        }
      );
      setDetailProject(result.project);
      setActivePhotoIndex(Math.max(0, result.project.photos.length - 1));
      setNewPhotoCaption('');
      await refreshProjects();
      showToast('Photo added to project gallery.');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDetailProject(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not attach photo.', 'error');
      }
    }
  };

  const handleSetAsCover = async (mediaAssetId: string) => {
    if (!detailProject) return;
    try {
      const result = await apiRequest<{ project: ProjectDetailDTO }>(
        `/api/projects/${detailProject.id}`,
        {
          method: 'PATCH',
          body: { coverMediaId: mediaAssetId },
        }
      );
      setDetailProject(result.project);
      await refreshProjects();
      showToast('Updated project cover photo live.');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setDetailProject(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not update cover photo.', 'error');
      }
    }
  };

  const handleConfirmDeletePhoto = async () => {
    if (!detailProject || !photoDeleteTarget) return;
    setPhotoDeleteBusy(true);
    try {
      const result = await apiRequest<{ project: ProjectDetailDTO }>(
        `/api/projects/${detailProject.id}/photos/${photoDeleteTarget.id}`,
        { method: 'DELETE' }
      );
      setDetailProject(result.project);
      setActivePhotoIndex(0);
      setPhotoDeleteTarget(null);
      await refreshProjects();
      showToast('Photo removed from gallery.', 'info');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setPhotoDeleteTarget(null);
        setDetailProject(null);
        handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not remove photo.', 'error');
      }
    } finally {
      setPhotoDeleteBusy(false);
    }
  };

  const activePhoto = detailProject?.photos[activePhotoIndex] ?? null;

  return (
    <div className="space-y-8 sm:space-y-10 min-w-0">
      {/* Header */}
      <section className="bg-surface rounded-[22px] p-6 sm:p-10 border border-neutralTone/20 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-block px-3 py-1 rounded-full bg-tertiary-light text-tertiary-dark text-xs font-bold">
            Impact Across Luxembourg
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight">
            Projects Showcase
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Explore LetzBeWell’s active initiatives, completed milestones, and upcoming collaborations
            across Luxembourg’s communes, schools, and workplaces.
          </p>
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            onClick={openCreateProject}
            className="btn-primary min-h-[46px] px-5 py-2.5 text-sm font-semibold shrink-0 self-start lg:self-end"
          >
            + New Project
          </button>
        ) : null}
      </section>

      {/* Status Filters */}
      <div
        role="tablist"
        aria-label="Filter projects by status"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {STATUS_FILTERS.map((tab) => {
          const active = activeStatus === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveStatus(tab.id)}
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

      {/* Projects Grid */}
      {visibleProjects.length === 0 ? (
        <div className="bg-surfaceLight rounded-[22px] p-8 sm:p-12 border border-neutralTone/20 text-center space-y-3">
          <h2 className="font-headline text-xl font-bold text-ink">
            No projects listed in this status yet
          </h2>
          {activeStatus !== 'all' ? (
            <button
              type="button"
              onClick={() => setActiveStatus('all')}
              className="btn-secondary min-h-[42px] px-5 text-sm font-semibold"
            >
              View All Projects
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProjects.map((project) => {
            const badge = statusBadge(project.status);
            return (
              <article
                key={project.id}
                className="bg-surfaceLight rounded-[22px] overflow-hidden border border-neutralTone/20 shadow-xs flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => void openProjectDetail(project.id)}
                  className="block w-full aspect-[16/10] bg-surface overflow-hidden relative text-left group"
                  aria-label={`Open project details for ${project.title}`}
                >
                  {project.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.coverUrl}
                      alt={project.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <ThemeArtwork
                      theme={project.presetTheme}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  {project.photoCount > 0 ? (
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-ink/80 text-canvas text-[11px] font-semibold">
                      {project.photoCount} {project.photoCount === 1 ? 'photo' : 'photos'}
                    </span>
                  ) : null}
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-canvas border border-neutralTone/20 text-xs font-semibold text-muted">
                        {project.beneficiary}
                      </span>
                    </div>

                    <h2 className="font-headline text-xl font-bold text-ink leading-snug">
                      {project.title}
                    </h2>

                    <p className="text-xs font-semibold text-muted">
                      📍 {project.location}
                      {project.dateLabel ? ` • ${project.dateLabel}` : ''}
                    </p>

                    <p className="text-sm text-muted leading-relaxed">{project.summary}</p>

                    {project.impact ? (
                      <div className="rounded-2xl bg-primary-light/70 border border-primary/30 px-3.5 py-2.5 text-xs text-primary-dark font-medium">
                        <strong>Impact:</strong> {project.impact}
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-neutralTone/15">
                    <button
                      type="button"
                      onClick={() => void openProjectDetail(project.id)}
                      className="btn-secondary w-full min-h-[44px] px-4 py-2 text-sm font-semibold"
                    >
                      {isAuthenticated ? 'Open Gallery & Photos' : 'View Details & Gallery'}
                    </button>

                    {isAuthenticated ? (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditProject(project)}
                          className="btn-outlined min-h-[36px] px-3 text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(project)}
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

      {/* Project Detail & Multi-Photo Gallery Modal */}
      <ModalDialog
        open={detailProject !== null || detailLoading}
        onClose={() => setDetailProject(null)}
        title={detailProject?.title ?? 'Loading Project…'}
        subtitle={
          detailProject
            ? `${detailProject.location}${detailProject.dateLabel ? ` • ${detailProject.dateLabel}` : ''} • ${detailProject.beneficiary}`
            : undefined
        }
        badge={detailProject ? statusBadge(detailProject.status).label : 'Project'}
        maxWidthClass="sm:max-w-3xl"
      >
        {detailLoading || !detailProject ? (
          <p className="text-sm text-muted py-6">Loading project gallery…</p>
        ) : (
          <div className="space-y-5">
            {/* Hero / Active Gallery Image */}
            <div className="rounded-2xl overflow-hidden bg-canvas border border-neutralTone/25 aspect-[16/9] relative">
              {activePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePhoto.url}
                  alt={activePhoto.altText || activePhoto.caption || detailProject.title}
                  className="w-full h-full object-cover"
                />
              ) : detailProject.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={detailProject.coverUrl}
                  alt={detailProject.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ThemeArtwork theme={detailProject.presetTheme} className="w-full h-full object-cover" />
              )}
            </div>

            {activePhoto?.caption ? (
              <p className="text-xs sm:text-sm text-muted italic">{activePhoto.caption}</p>
            ) : null}

            {/* Thumbnail Strip */}
            {detailProject.photos.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {detailProject.photos.map((photo, idx) => {
                    const selected = idx === activePhotoIndex;
                    const isCover = photo.mediaAssetId === detailProject.coverMediaId;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        className={`relative shrink-0 w-20 h-14 rounded-xl overflow-hidden border-2 transition ${
                          selected ? 'border-primary-dark' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        aria-label={`View gallery photo ${idx + 1}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.altText || `Photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {isCover ? (
                          <span className="absolute bottom-0 inset-x-0 bg-ink/80 text-canvas text-[9px] font-bold text-center py-0.5">
                            Cover
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {isAuthenticated && activePhoto ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activePhoto.mediaAssetId !== detailProject.coverMediaId ? (
                      <button
                        type="button"
                        onClick={() => void handleSetAsCover(activePhoto.mediaAssetId)}
                        className="btn-secondary min-h-[38px] px-3.5 text-xs font-semibold"
                      >
                        Set as Cover Photo
                      </button>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-secondary-light text-secondary-dark text-xs font-bold">
                        Current Cover Photo
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPhotoDeleteTarget(activePhoto)}
                      className="min-h-[38px] px-3.5 rounded-full bg-tertiary-light text-tertiary-dark hover:bg-tertiary/30 text-xs font-semibold transition"
                    >
                      Remove Photo
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            <p className="text-sm sm:text-base text-ink/90 leading-relaxed">
              {detailProject.summary}
            </p>

            {detailProject.impact ? (
              <div className="rounded-2xl bg-secondary-light/70 border border-secondary/35 p-4 text-sm text-secondary-dark">
                <strong>Measured Impact:</strong> {detailProject.impact}
              </div>
            ) : null}

            {/* Editor Photo Upload Panel */}
            {isAuthenticated ? (
              <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4 space-y-3">
                <h2 className="font-headline font-bold text-sm text-ink">
                  Add Photo to Project Gallery
                </h2>
                <input
                  type="text"
                  value={newPhotoCaption}
                  onChange={(e) => setNewPhotoCaption(e.target.value)}
                  placeholder="Optional caption for the new photo"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-surfaceLight border border-neutralTone/30 text-xs sm:text-sm text-ink"
                />
                <ImageUploadField
                  label="Upload Gallery Photo"
                  valueUrl=""
                  altText={newPhotoCaption || detailProject.title}
                  onUploadingChange={setPhotoUploading}
                  onSessionExpired={() => {
                    setDetailProject(null);
                    handleSessionExpired();
                  }}
                  onChange={(uploaded) => {
                    if (uploaded.mediaId) {
                      void handleAttachGalleryPhoto(uploaded.mediaId);
                    }
                  }}
                />
                {photoUploading ? (
                  <p className="text-xs text-muted">Uploading photo to gallery…</p>
                ) : null}
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setDetailProject(null)}
                className="btn-secondary min-h-[42px] px-5 text-sm font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Editor Create/Edit Project Modal */}
      {isAuthenticated ? (
        <>
          <ModalDialog
            open={editorMode !== null}
            onClose={saveBusy ? () => undefined : () => setEditorMode(null)}
            title={editorMode === 'create' ? 'Add New Project' : 'Edit Project'}
            subtitle="Showcase a LetzBeWell initiative live on the Projects page."
            badge="Project Manager"
            maxWidthClass="sm:max-w-xl"
            dismissOnBackdrop={false}
          >
            <form onSubmit={handleSaveProject} className="space-y-4">
              {saveError ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-tertiary-light border border-tertiary/40 px-4 py-3 text-xs font-semibold text-tertiary-dark"
                >
                  {saveError}
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Project Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Status *</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as ProjectStatus })
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    <option value="present">Present (Active)</option>
                    <option value="past">Past (Completed)</option>
                    <option value="future">Future (Upcoming)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Beneficiary *</label>
                  <input
                    type="text"
                    required
                    value={form.beneficiary}
                    onChange={(e) => setForm({ ...form, beneficiary: e.target.value })}
                    placeholder="Kids, Caregivers…"
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Illustration Theme</label>
                  <select
                    value={form.presetTheme}
                    onChange={(e) =>
                      setForm({ ...form, presetTheme: e.target.value as ProjectTheme })
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  >
                    <option value="amber">Warm Amber</option>
                    <option value="mint">Fresh Mint</option>
                    <option value="coral">Soft Coral</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Timeline Label</label>
                  <input
                    type="text"
                    value={form.dateLabel}
                    onChange={(e) => setForm({ ...form, dateLabel: e.target.value })}
                    placeholder="e.g. 2026 – Present"
                    className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Summary *</label>
                <textarea
                  rows={3}
                  required
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">Impact Highlight</label>
                <input
                  type="text"
                  value={form.impact}
                  onChange={(e) => setForm({ ...form, impact: e.target.value })}
                  placeholder="e.g. 620+ children participating weekly"
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-canvas border border-neutralTone/35 text-sm text-ink"
                />
              </div>

              <div className="rounded-2xl bg-canvas border border-neutralTone/25 p-4">
                <ImageUploadField
                  label="Cover Photo (Optional — falls back to Illustration Theme when empty)"
                  valueUrl={form.coverUrl}
                  altText={form.title || 'Project cover'}
                  onUploadingChange={setCoverUploading}
                  onSessionExpired={() => {
                    setEditorMode(null);
                    handleSessionExpired();
                  }}
                  onChange={(uploaded) =>
                    setForm((prev) => ({
                      ...prev,
                      coverMediaId: uploaded.mediaId ?? null,
                      coverUrl: uploaded.url,
                    }))
                  }
                  onClear={() =>
                    setForm((prev) => ({
                      ...prev,
                      coverMediaId: null,
                      coverUrl: '',
                    }))
                  }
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
                  disabled={saveBusy || coverUploading}
                  className="btn-primary min-h-[44px] px-6 text-sm font-semibold"
                >
                  {coverUploading
                    ? 'Uploading Photo…'
                    : saveBusy
                      ? 'Saving Live…'
                      : 'Save Live'}
                </button>
              </div>
            </form>
          </ModalDialog>

          <ConfirmDialog
            open={deleteTarget !== null}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDeleteProject}
            title={deleteTarget ? `Delete "${deleteTarget.title}"?` : 'Delete Project?'}
            description="This will permanently remove the project and its gallery photos."
            confirmLabel="Delete Project"
            busy={deleteBusy}
          />

          <ConfirmDialog
            open={photoDeleteTarget !== null}
            onCancel={() => setPhotoDeleteTarget(null)}
            onConfirm={handleConfirmDeletePhoto}
            title="Remove this photo?"
            description="This photo will be removed from the project gallery. If it is the cover photo, the next remaining photo will become the cover automatically."
            confirmLabel="Remove Photo"
            busy={photoDeleteBusy}
          />
        </>
      ) : null}
    </div>
  );
}
