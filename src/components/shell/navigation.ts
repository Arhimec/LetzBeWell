import type { NavPageDTO } from '@/modules/page-cms';

export interface SiteNavItem {
  href: string;
  label: string;
  key: string;
  description?: string;
  children?: SiteNavItem[];
}

const RESERVED_MODULE_LINKS: SiteNavItem[] = [
  { key: 'projects', href: '/projects', label: 'Projects' },
  { key: 'resources', href: '/resources', label: 'Resources' },
  { key: 'programs', href: '/programs', label: 'Programs' },
  { key: 'events', href: '/events', label: 'Events' },
  { key: 'contact', href: '/contact', label: 'Contact' },
];

export function isHrefActive(pathname: string, href: string): boolean {
  if (href === '/') {
    return pathname === '/' || pathname === '/home';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isNavItemActive(pathname: string, item: SiteNavItem): boolean {
  if (isHrefActive(pathname, item.href)) {
    return true;
  }
  if (item.children && item.children.length > 0) {
    return item.children.some((child) => isHrefActive(pathname, child.href));
  }
  return false;
}

/**
 * Merges CMS-managed visible navigation pages (Home, About with nested Team submenu, and custom pages)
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

  const teamItem = cmsItems.find((item) => item.key === 'team');
  const aboutItem = cmsItems.find((item) => item.key === 'about');

  const leadingCore: SiteNavItem[] = [];
  const homeItem = cmsItems.find((item) => item.key === 'home');
  if (homeItem) {
    leadingCore.push(homeItem);
  }

  if (aboutItem) {
    if (teamItem) {
      leadingCore.push({
        ...aboutItem,
        children: [
          {
            key: 'about-overview',
            href: aboutItem.href,
            label: aboutItem.label === 'About' ? 'About Us' : aboutItem.label,
            description: 'Mission, vision & values',
          },
          {
            key: 'team',
            href: teamItem.href,
            label: teamItem.label === 'Team' ? 'Our Team' : teamItem.label,
            description: 'Founder & facilitators',
          },
        ],
      });
    } else {
      leadingCore.push(aboutItem);
    }
  } else if (teamItem) {
    // Fallback if About page was hidden/removed by Editor while Team remains visible
    leadingCore.push(teamItem);
  }

  const customPages = cmsItems.filter(
    (item) =>
      item.key !== 'home' &&
      item.key !== 'about' &&
      item.key !== 'team' &&
      !RESERVED_MODULE_LINKS.some((m) => m.href === item.href)
  );

  return [...leadingCore, ...RESERVED_MODULE_LINKS, ...customPages];
}
