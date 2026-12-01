import type { NavPageDTO } from '@/modules/page-cms';

export interface SiteNavItem {
  href: string;
  label: string;
  key: string;
}

const RESERVED_MODULE_LINKS: SiteNavItem[] = [
  { key: 'projects', href: '/projects', label: 'Projects' },
  { key: 'resources', href: '/resources', label: 'Resources' },
  { key: 'programs', href: '/programs', label: 'Programs' },
  { key: 'events', href: '/events', label: 'Events' },
  { key: 'contact', href: '/contact', label: 'Contact' },
];

/**
 * Merges CMS-managed visible navigation pages (Home, About, Team, and any custom pages)
 * with LetzBeWell's dedicated interactive modules (Projects, Resources, Programs, Events, Contact).
 */
export function buildSiteNavItems(cmsNavPages: NavPageDTO[]): SiteNavItem[] {
  const cmsItems: SiteNavItem[] = cmsNavPages.map((page) => ({
    key: page.slug,
    href: page.slug === 'home' ? '/' : `/${page.slug}`,
    label: page.title,
  }));

  const hasHome = cmsItems.some((item) => item.href === '/');
  if (!hasHome) {
    cmsItems.unshift({ key: 'home', href: '/', label: 'Home' });
  }

  // Insert core CMS pages first (Home, About, Team), then interactive modules, then additional custom CMS pages
  const leadingCore = cmsItems.filter(
    (item) => item.key === 'home' || item.key === 'about' || item.key === 'team'
  );
  const customPages = cmsItems.filter(
    (item) =>
      item.key !== 'home' &&
      item.key !== 'about' &&
      item.key !== 'team' &&
      !RESERVED_MODULE_LINKS.some((m) => m.href === item.href)
  );

  return [...leadingCore, ...RESERVED_MODULE_LINKS, ...customPages];
}
