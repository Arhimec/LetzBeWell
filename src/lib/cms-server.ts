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
} from '@/modules/page-cms';
import {
  createResourcesShowcaseServices,
  type ProjectSummaryDTO,
  type ResourceDTO,
} from '@/modules/resources-showcase';

let corePagesChecked = false;
let eventsSeedChecked = false;
let programsSeedChecked = false;
let showcaseSeedChecked = false;

export async function ensureCorePagesSeeded(): Promise<void> {
  if (corePagesChecked) return;
  const { seedInitialPages } = createPageCmsServices();
  await seedInitialPages();
  corePagesChecked = true;
}

export async function ensureEventsSeeded(): Promise<void> {
  if (eventsSeedChecked) return;
  const { seedInitialEvents } = createEventServices();
  await seedInitialEvents();
  eventsSeedChecked = true;
}

export async function ensureProgramsSeeded(): Promise<void> {
  if (programsSeedChecked) return;
  const { seedInitialPrograms } = createProgramAndContactServices();
  await seedInitialPrograms();
  programsSeedChecked = true;
}

export async function ensureShowcaseSeeded(): Promise<void> {
  if (showcaseSeedChecked) return;
  const { seedInitialShowcase } = createResourcesShowcaseServices();
  await seedInitialShowcase();
  showcaseSeedChecked = true;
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
