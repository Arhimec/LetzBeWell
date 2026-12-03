'use client';

import React from 'react';
import type { EditorProfile } from '@/modules/auth-media';
import type { NavPageDTO } from '@/modules/page-cms';
import type { SiteTypographySettings } from '@/modules/page-cms/domain/typography';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { PageManagerModal } from '@/components/cms/PageManagerModal';
import { EditorAuthProvider } from './EditorAuthProvider';
import { EditorLoginModal } from './EditorLoginModal';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { SiteTypographyModal } from './SiteTypographyModal';

export interface SiteShellProps {
  initialEditor: EditorProfile | null;
  initialNavPages: NavPageDTO[];
  initialTypography?: SiteTypographySettings;
  children: React.ReactNode;
}

export function SiteShell({
  initialEditor,
  initialNavPages,
  initialTypography,
  children,
}: SiteShellProps) {
  return (
    <ToastProvider>
      <EditorAuthProvider
        initialEditor={initialEditor}
        initialNavPages={initialNavPages}
        initialTypography={initialTypography}
      >
        <div className="min-h-screen flex flex-col selection:bg-primary/30 selection:text-ink pb-20 md:pb-0">
          <SiteHeader />
          <main className="flex-grow max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12">
            {children}
          </main>
          <SiteFooter />
          <EditorLoginModal />
          <PageManagerModal />
          <SiteTypographyModal />
        </div>
      </EditorAuthProvider>
    </ToastProvider>
  );
}
