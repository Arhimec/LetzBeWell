'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandHeaderLogo } from '@/components/brand/LetzBeWellLogo';
import { useEditorAuth } from './EditorAuthProvider';
import {
  buildSiteNavItems,
  isHrefActive,
  isNavItemActive,
  type SiteNavItem,
} from './navigation';

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const {
    editor,
    isAuthenticated,
    navPages,
    openLoginModal,
    openPageManager,
    openTypographyModal,
    logout,
  } = useEditorAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdownKey, setOpenDropdownKey] = useState<string | null>(null);
  const desktopNavRef = useRef<HTMLElement | null>(null);

  const navItems = buildSiteNavItems(navPages);
  const activeParentWithChildren =
    navItems.find((item) => item.children && item.children.length > 0 && isNavItemActive(pathname, item)) ??
    null;

  // Auto-close mobile drawer and desktop dropdown whenever route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenDropdownKey(null);
  }, [pathname]);

  // Auto-close mobile drawer when viewport expands to desktop (>= 768px)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleViewportChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setMobileMenuOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleViewportChange);
    return () => mediaQuery.removeEventListener('change', handleViewportChange);
  }, []);

  // Close desktop dropdown on outside click or Escape key
  useEffect(() => {
    if (!openDropdownKey) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (desktopNavRef.current && !desktopNavRef.current.contains(event.target as Node)) {
        setOpenDropdownKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdownKey(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdownKey]);

  const renderDesktopNavItem = (item: SiteNavItem) => {
    const active = isNavItemActive(pathname, item);
    const hasChildren = Boolean(item.children && item.children.length > 0);

    if (!hasChildren || !item.children) {
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={`px-3 lg:px-4 py-1.5 rounded-full text-xs lg:text-sm font-medium whitespace-nowrap transition-all ${
            active
              ? 'bg-ink text-canvas shadow-sm'
              : 'text-ink/85 hover:bg-surfaceLight hover:text-ink'
          }`}
        >
          {item.label}
        </Link>
      );
    }

    const isOpen = openDropdownKey === item.key;

    return (
      <div
        key={item.key}
        className="relative"
        onMouseEnter={() => setOpenDropdownKey(item.key)}
        onMouseLeave={() => setOpenDropdownKey((prev) => (prev === item.key ? null : prev))}
      >
        <button
          type="button"
          onClick={() => setOpenDropdownKey((prev) => (prev === item.key ? null : item.key))}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={`nav-submenu-${item.key}`}
          className={`inline-flex items-center gap-1.5 px-3 lg:px-4 py-1.5 rounded-full text-xs lg:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
            active
              ? 'bg-ink text-canvas shadow-sm'
              : isOpen
                ? 'bg-surfaceLight text-ink'
                : 'text-ink/85 hover:bg-surfaceLight hover:text-ink'
          }`}
        >
          <span>{item.label}</span>
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </button>

        {isOpen ? (
          <div className="absolute left-0 top-full pt-2 z-50">
            <div
              id={`nav-submenu-${item.key}`}
              role="menu"
              aria-label={`${item.label} pages`}
              className="min-w-[228px] rounded-2xl bg-surfaceLight border border-neutralTone/25 shadow-lg p-1.5 space-y-1"
            >
              {item.children.map((child) => {
                const childActive = isHrefActive(pathname, child.href);
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    role="menuitem"
                    aria-current={childActive ? 'page' : undefined}
                    onClick={() => setOpenDropdownKey(null)}
                    className={`block rounded-xl px-3.5 py-2.5 transition ${
                      childActive
                        ? 'bg-ink text-canvas shadow-xs'
                        : 'text-ink hover:bg-surface'
                    }`}
                  >
                    <span className="block text-sm font-semibold leading-snug">{child.label}</span>
                    {child.description ? (
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          childActive ? 'text-canvas/80' : 'text-muted'
                        }`}
                      >
                        {child.description}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-neutralTone/25">
        {/* Live Editor Mode Banner when authenticated */}
        {isAuthenticated ? (
          <div className="bg-secondary-dark text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full bg-secondary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold truncate">
                  Editor Mode Active — {editor?.displayName}
                </span>
                <span className="hidden sm:inline text-white/75">
                  • Changes publish live immediately
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openTypographyModal}
                  className="min-h-[34px] px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold transition"
                >
                  Fonts &amp; Colors
                </button>
                <button
                  type="button"
                  onClick={openPageManager}
                  className="min-h-[34px] px-3.5 py-1 rounded-full bg-primary text-ink font-semibold hover:bg-primary-soft transition"
                >
                  Manage Pages
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="min-h-[34px] px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold transition"
                >
                  Log Out
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20 gap-3 lg:gap-4">
            <Link
              href="/"
              className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-dark rounded-2xl shrink-0"
              aria-label="LetzBeWell Home"
            >
              <BrandHeaderLogo />
            </Link>

            {/* Desktop Centered Pill Navigation (overflow-visible so dropdown submenus never clip) */}
            <nav
              ref={desktopNavRef}
              aria-label="Primary Navigation"
              className="hidden md:flex items-center justify-center flex-wrap gap-0.5 lg:gap-1 bg-surface/85 p-1.5 rounded-full border border-neutralTone/20 overflow-visible"
            >
              {navItems.map(renderDesktopNavItem)}
            </nav>

            {/* Right Controls: Editor Auth & Mobile Drawer Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="btn-outlined px-3 sm:px-4 min-h-[44px] sm:min-h-[40px] text-xs lg:text-sm font-semibold flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
                >
                  <span
                    className="w-2 h-2 rounded-full bg-secondary shrink-0"
                    aria-hidden="true"
                  />
                  <span>Log Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openLoginModal()}
                  className="btn-outlined px-3 sm:px-4 min-h-[44px] sm:min-h-[40px] text-xs lg:text-sm font-medium flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
                >
                  <span
                    className="w-2 h-2 rounded-full bg-neutralTone shrink-0"
                    aria-hidden="true"
                  />
                  <span>Editor</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="md:hidden w-11 h-11 flex items-center justify-center rounded-full bg-surface text-ink hover:bg-neutralTone/25 transition"
              >
                {mobileMenuOpen ? (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Quick-Swipe Section Strip (< 768px) */}
        <div className="md:hidden border-t border-neutralTone/15 bg-canvas/95">
          <nav
            aria-label="Quick section navigation"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2"
          >
            {navItems.map((item) => {
              const active = isNavItemActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    active
                      ? 'bg-ink text-canvas'
                      : 'bg-surface text-ink/85 hover:bg-surfaceLight'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Contextual mobile sub-strip when viewing a grouped section (e.g. About / Team) */}
          {activeParentWithChildren?.children ? (
            <nav
              aria-label={`${activeParentWithChildren.label} section pages`}
              className="flex items-center gap-1.5 px-4 pb-2 pt-0.5 border-t border-neutralTone/10 bg-surface/40"
            >
              {activeParentWithChildren.children.map((child) => {
                const childActive = isHrefActive(pathname, child.href);
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    aria-current={childActive ? 'page' : undefined}
                    className={`min-h-[34px] inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold transition ${
                      childActive
                        ? 'bg-primary text-ink shadow-xs'
                        : 'bg-surfaceLight text-ink/80 border border-neutralTone/20'
                    }`}
                  >
                    {child.label}
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>

        {/* Mobile Full Navigation Drawer (< 768px) */}
        {mobileMenuOpen ? (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile menu"
            className="md:hidden bg-canvas border-b border-neutralTone/25 px-4 pt-3 pb-5 space-y-1.5 max-h-[72dvh] overflow-y-auto shadow-lg"
          >
            {navItems.map((item) => {
              const active = isNavItemActive(pathname, item);
              if (item.children && item.children.length > 0) {
                return (
                  <div
                    key={item.key}
                    className="rounded-2xl bg-surface/65 border border-neutralTone/15 p-2 space-y-1"
                  >
                    <div className="px-3 pt-1 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                      {item.label}
                    </div>
                    <div className="pl-2 space-y-1 border-l-2 border-primary/50 ml-2">
                      {item.children.map((child) => {
                        const childActive = isHrefActive(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMobileMenuOpen(false)}
                            aria-current={childActive ? 'page' : undefined}
                            className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-full text-sm font-medium transition ${
                              childActive
                                ? 'bg-ink text-canvas'
                                : 'text-ink hover:bg-surfaceLight'
                            }`}
                          >
                            <span>{child.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[48px] flex items-center px-4 py-2.5 rounded-full text-sm font-medium transition ${
                    active
                      ? 'bg-ink text-canvas'
                      : 'text-ink hover:bg-surface'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {isAuthenticated ? (
              <div className="pt-2 border-t border-neutralTone/20 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openTypographyModal();
                  }}
                  className="btn-outlined w-full min-h-[48px] px-4 py-2.5 text-sm font-semibold"
                >
                  Fonts &amp; Colors
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openPageManager();
                  }}
                  className="btn-amber w-full min-h-[48px] px-4 py-2.5 text-sm font-semibold"
                >
                  Manage Pages
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="btn-secondary w-full min-h-[48px] px-4 py-2.5 text-sm font-semibold"
                >
                  Log Out ({editor?.displayName})
                </button>
              </div>
            ) : null}
          </nav>
        ) : null}
      </header>

      {/* Mobile Fixed Bottom Thumb Bar (< 768px) */}
      <nav
        aria-label="Bottom mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-canvas/95 backdrop-blur-md border-t border-neutralTone/25 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { href: '/', label: 'Home' },
            { href: '/programs', label: 'Programs' },
            { href: '/events', label: 'Events' },
            { href: '/resources', label: 'Resources' },
          ].map((item) => {
            const active = isHrefActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[46px] rounded-2xl flex flex-col items-center justify-center px-1 text-[11px] font-semibold transition ${
                  active ? 'bg-ink text-canvas' : 'text-muted hover:text-ink hover:bg-surface/70'
                }`}
              >
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            className={`min-h-[46px] rounded-2xl flex flex-col items-center justify-center px-1 text-[11px] font-semibold transition ${
              mobileMenuOpen
                ? 'bg-primary text-ink'
                : 'text-muted hover:text-ink hover:bg-surface/70'
            }`}
          >
            <span>{mobileMenuOpen ? 'Close' : 'More'}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
