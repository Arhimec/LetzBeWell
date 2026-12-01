'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api-client';
import type { EditorProfile } from '@/modules/auth-media';
import type { NavPageDTO } from '@/modules/page-cms';
import { useToast } from '@/components/ui/ToastProvider';

interface EditorAuthContextValue {
  editor: EditorProfile | null;
  isAuthenticated: boolean;
  navPages: NavPageDTO[];
  loginModalOpen: boolean;
  loginReason: string | null;
  pageManagerOpen: boolean;
  openLoginModal: (reason?: string) => void;
  closeLoginModal: () => void;
  openPageManager: () => void;
  closePageManager: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshNavPages: () => Promise<void>;
  handleSessionExpired: () => void;
}

const EditorAuthContext = createContext<EditorAuthContextValue | null>(null);

export interface EditorAuthProviderProps {
  initialEditor: EditorProfile | null;
  initialNavPages: NavPageDTO[];
  children: React.ReactNode;
}

export function EditorAuthProvider({
  initialEditor,
  initialNavPages,
  children,
}: EditorAuthProviderProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [editor, setEditor] = useState<EditorProfile | null>(initialEditor);
  const [navPages, setNavPages] = useState<NavPageDTO[]>(initialNavPages);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<string | null>(null);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);

  useEffect(() => {
    setNavPages(initialNavPages);
  }, [initialNavPages]);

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
        loginModalOpen,
        loginReason,
        pageManagerOpen,
        openLoginModal,
        closeLoginModal,
        openPageManager,
        closePageManager,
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
