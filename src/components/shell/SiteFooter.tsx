'use client';

import React from 'react';
import Link from 'next/link';
import { BrandHeaderLogo } from '@/components/brand/LetzBeWellLogo';
import { useEditorAuth } from './EditorAuthProvider';

export function SiteFooter() {
  const {
    editor,
    isAuthenticated,
    openLoginModal,
    openPageManager,
    openTypographyModal,
    logout,
  } = useEditorAuth();

  return (
    <footer className="mt-16 border-t border-neutralTone/25 bg-surface/65">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-block" aria-label="LetzBeWell Home">
              <BrandHeaderLogo compact />
            </Link>
            <p className="text-sm text-muted leading-relaxed max-w-md">
              LetzBeWell a.s.b.l. is a nonprofit association in Luxembourg cultivating emotional
              resilience and everyday mental wellbeing for children, parents, educators, and
              workplaces.
            </p>
            <div className="tri-divider space-y-1 max-w-[140px]">
              <span className="bg-primary-dark w-24" />
              <span className="bg-secondary-dark w-32" />
              <span className="bg-tertiary-dark w-20" />
            </div>
          </div>

          <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h2 className="font-headline font-bold text-xs uppercase tracking-wider text-ink">
                Explore
              </h2>
              <ul className="space-y-1.5 text-muted">
                <li>
                  <Link href="/about" className="hover:text-ink transition">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="hover:text-ink transition">
                    Our Team
                  </Link>
                </li>
                <li>
                  <Link href="/projects" className="hover:text-ink transition">
                    Projects
                  </Link>
                </li>
                <li>
                  <Link href="/resources" className="hover:text-ink transition">
                    Resources
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="font-headline font-bold text-xs uppercase tracking-wider text-ink">
                Get Involved
              </h2>
              <ul className="space-y-1.5 text-muted">
                <li>
                  <Link href="/programs" className="hover:text-ink transition">
                    Shop Programs
                  </Link>
                </li>
                <li>
                  <Link href="/events" className="hover:text-ink transition">
                    Upcoming Events
                  </Link>
                </li>
                <li>
                  <Link href="/chat" className="hover:text-ink transition">
                    Ask Us (Assistant)
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-ink transition">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="font-headline font-bold text-xs uppercase tracking-wider text-ink">
              Staff Editing
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              {isAuthenticated
                ? `Signed in as ${editor?.displayName}. You can edit pages and sections live directly on the site.`
                : 'Are you part of the LetzBeWell team? Sign in to manage pages, events, programs, and resources.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={openTypographyModal}
                    className="btn-secondary min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold"
                  >
                    Fonts &amp; Colors
                  </button>
                  <button
                    type="button"
                    onClick={openPageManager}
                    className="btn-amber min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold"
                  >
                    Manage Pages
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="btn-outlined min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="btn-outlined min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-semibold"
                >
                  Editor Sign In
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-neutralTone/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>© {new Date().getFullYear()} LetzBeWell a.s.b.l. — Luxembourg.</p>
          <p>Cultivating emotional resilience &amp; everyday wellbeing.</p>
        </div>
      </div>
    </footer>
  );
}
