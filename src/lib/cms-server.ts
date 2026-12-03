import { cookies } from 'next/headers';
import {
  SESSION_COOKIE_NAME,
  createAuthService,
  type EditorProfile,
} from '@/modules/auth-media';
import {
  createEventServices,
  createProgramAndContactServices,
  type EventDTO,
  type ProgramEntity,
} from '@/modules/events-programs';
import {
  createPageCmsServices,
  type NavPageDTO,
  type PageWithSectionsDTO,
  type SiteTypographySettings,
} from '@/modules/page-cms';
import {
  createResourcesShowcaseServices,
  type ProjectSummaryDTO,
  type ResourceDTO,
} from '@/modules/resources-showcase';

let corePagesPromise: Promise<void> | null = null;
let eventsSeedPromise: Promise<void> | null = null;
let programsSeedPromise: Promise<void> | null = null;
let showcaseSeedPromise: Promise<void> | null = null;

export async function ensureCorePagesSeeded(): Promise<void> {
  if (!corePagesPromise) {
    corePagesPromise = createPageCmsServices()
      .seedInitialPages()
      .then(() => undefined)
      .catch((err) => {
        corePagesPromise = null;
        throw err;
      });
  }
  return corePagesPromise;
}

export async function ensureEventsSeeded(): Promise<void> {
  if (!eventsSeedPromise) {
    eventsSeedPromise = createEventServices()
      .seedInitialEvents()
      .then(() => undefined)
      .catch((err) => {
        eventsSeedPromise = null;
        throw err;
      });
  }
  return eventsSeedPromise;
}

export async function ensureProgramsSeeded(): Promise<void> {
  if (!programsSeedPromise) {
    programsSeedPromise = createProgramAndContactServices()
      .seedInitialPrograms()
      .then(() => undefined)
      .catch((err) => {
        programsSeedPromise = null;
        throw err;
      });
  }
  return programsSeedPromise;
}

export async function ensureShowcaseSeeded(): Promise<void> {
  if (!showcaseSeedPromise) {
    showcaseSeedPromise = createResourcesShowcaseServices()
      .seedInitialShowcase()
      .then(() => undefined)
      .catch((err) => {
        showcaseSeedPromise = null;
        throw err;
      });
  }
  return showcaseSeedPromise;
}

export async function getServerEditorSession(): Promise<EditorProfile | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    if (!rawToken) return null;
    const authService = createAuthService();
    return await authService.getSessionEditor(rawToken);
  } catch {
    return null;
  }
}

export async function getServerNavPages(): Promise<NavPageDTO[]> {
  await ensureCorePagesSeeded();
  const { pageService } = createPageCmsServices();
  return pageService.listNavPages();
}

export async function getServerSiteTypography(): Promise<SiteTypographySettings> {
  const { siteSettingsService } = createPageCmsServices();
  return siteSettingsService.getTypographySettings();
}

export async function getServerCmsPage(slug: string): Promise<PageWithSectionsDTO | null> {
  await ensureCorePagesSeeded();
  const { pageService } = createPageCmsServices();
  try {
    return await pageService.getPageBySlugOrId(slug);
  } catch {
    return null;
  }
}

export async function getServerEvents(): Promise<EventDTO[]> {
  await ensureEventsSeeded();
  const { eventService } = createEventServices();
  return eventService.listEvents();
}

export async function getServerNextOpenEvent(): Promise<EventDTO | null> {
  const events = await getServerEvents();
  const nowMs = Date.now();
  const upcomingOpen = events.find((ev) => !ev.isFull && Date.parse(ev.endsAt) >= nowMs);
  return upcomingOpen ?? events.find((ev) => !ev.isFull) ?? events[0] ?? null;
}

export async function getServerPrograms(): Promise<ProgramEntity[]> {
  await ensureProgramsSeeded();
  const { programService } = createProgramAndContactServices();
  return programService.listPrograms();
}

export async function getServerResources(): Promise<ResourceDTO[]> {
  await ensureShowcaseSeeded();
  const { resourceService } = createResourcesShowcaseServices();
  return resourceService.listResources();
}

export async function getServerProjects(options?: {
  featured?: boolean;
}): Promise<ProjectSummaryDTO[]> {
  await ensureShowcaseSeeded();
  const { projectService } = createResourcesShowcaseServices();
  return projectService.listProjects(options);
}
