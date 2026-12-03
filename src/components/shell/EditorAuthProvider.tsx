'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api-client';
import type { EditorProfile } from '@/modules/auth-media';
import type { NavPageDTO } from '@/modules/page-cms';
import {
  DEFAULT_SITE_TYPOGRAPHY,
  buildSiteTypographyCssVars,
  type SiteTypographySettings,
} from '@/modules/page-cms/domain/typography';
import { useToast } from '@/components/ui/ToastProvider';

interface EditorAuthContextValue {
  editor: EditorProfile | null;
  isAuthenticated: boolean;
  navPages: NavPageDTO[];
  siteTypography: SiteTypographySettings;
  loginModalOpen: boolean;
  loginReason: string | null;
  pageManagerOpen: boolean;
  typographyModalOpen: boolean;
  openLoginModal: (reason?: string) => void;
  closeLoginModal: () => void;
  openPageManager: () => void;
  closePageManager: () => void;
  openTypographyModal: () => void;
  closeTypographyModal: () => void;
  applySiteTypography: (next: SiteTypographySettings) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshNavPages: () => Promise<void>;
  handleSessionExpired: () => void;
}

const EditorAuthContext = createContext<EditorAuthContextValue | null>(null);

export interface EditorAuthProviderProps {
  initialEditor: EditorProfile | null;
  initialNavPages: NavPageDTO[];
  initialTypography?: SiteTypographySettings;
  children: React.ReactNode;
}

export function EditorAuthProvider({
  initialEditor,
  initialNavPages,
  initialTypography = DEFAULT_SITE_TYPOGRAPHY,
  children,
}: EditorAuthProviderProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [editor, setEditor] = useState<EditorProfile | null>(initialEditor);
  const [navPages, setNavPages] = useState<NavPageDTO[]>(initialNavPages);
  const [siteTypography, setSiteTypography] = useState<SiteTypographySettings>(initialTypography);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<string | null>(null);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);
  const [typographyModalOpen, setTypographyModalOpen] = useState(false);

  useEffect(() => {
    setNavPages(initialNavPages);
  }, [initialNavPages]);

  useEffect(() => {
    setSiteTypography(initialTypography);
  }, [initialTypography]);

  const applySiteTypography = useCallback((next: SiteTypographySettings) => {
    setSiteTypography(next);
    if (typeof document !== 'undefined') {
      const vars = buildSiteTypographyCssVars(next);
      const root = document.documentElement;
      for (const [prop, val] of Object.entries(vars)) {
        root.style.setProperty(prop, val);
      }
    }
  }, []);

  const openLoginModal = useCallback((reason?: string) => {
    setLoginReason(reason ?? null);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setLoginReason(null);
  }, []);

  const openPageManager = useCallback(() => {
    setPageManagerOpen(true);
  }, []);

  const closePageManager = useCallback(() => {
    setPageManagerOpen(false);
  }, []);

  const openTypographyModal = useCallback(() => {
    setTypographyModalOpen(true);
  }, []);

  const closeTypographyModal = useCallback(() => {
    setTypographyModalOpen(false);
  }, []);

  const refreshNavPages = useCallback(async () => {
    try {
      const data = await apiRequest<{ items: NavPageDTO[] }>('/api/pages/nav');
      setNavPages(data.items);
    } catch {
      // Keep existing nav items on transient error
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await apiRequest<{ editor: EditorProfile }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setEditor(result.editor);
      setLoginModalOpen(false);
      setLoginReason(null);
      showToast(`Signed in as ${result.editor.displayName}. Inline editing is now active.`);
      router.refresh();
    },
    [router, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest<void>('/api/auth/logout', { method: 'POST' });
    } finally {
      setEditor(null);
      setPageManagerOpen(false);
      setTypographyModalOpen(false);
      showToast('Signed out of Editor mode.', 'info');
      router.refresh();
    }
  }, [router, showToast]);

  const handleSessionExpired = useCallback(() => {
    setEditor(null);
    openLoginModal('Your editor session expired. Sign in again to keep editing.');
  }, [openLoginModal]);

  return (
    <EditorAuthContext.Provider
      value={{
        editor,
        isAuthenticated: editor !== null,
        navPages,
        siteTypography,
        loginModalOpen,
        loginReason,
        pageManagerOpen,
        typographyModalOpen,
        openLoginModal,
        closeLoginModal,
        openPageManager,
        closePageManager,
        openTypographyModal,
        closeTypographyModal,
        applySiteTypography,
        login,
        logout,
        refreshNavPages,
        handleSessionExpired,
      }}
    >
      {children}
    </EditorAuthContext.Provider>
  );
}

export function useEditorAuth(): EditorAuthContextValue {
  const ctx = useContext(EditorAuthContext);
  if (!ctx) {
    throw new Error('useEditorAuth must be used within an EditorAuthProvider');
  }
  return ctx;
}
