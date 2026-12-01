import { getDatabaseHandle } from '@/db/client';
import { createEventServices, createProgramAndContactServices } from '@/modules/events-programs';
import { createPageCmsServices } from '@/modules/page-cms';
import { createResourcesShowcaseServices } from '@/modules/resources-showcase';

async function main() {
  try {
    const { seedInitialPages } = createPageCmsServices();
    const { seedInitialEvents } = createEventServices();
    const { seedInitialPrograms } = createProgramAndContactServices();
    const { seedInitialShowcase } = createResourcesShowcaseServices();

    const [{ seededSlugs }, { seededCount: seededEvents }, { seededCount: seededPrograms }, { seededResources, seededProjects }] =
      await Promise.all([
        seedInitialPages(),
        seedInitialEvents(),
        seedInitialPrograms(),
        seedInitialShowcase(),
      ]);

    console.log(
      JSON.stringify(
        {
          pages: seededSlugs,
          events: seededEvents,
          programs: seededPrograms,
          resources: seededResources,
          projects: seededProjects,
        },
        null,
        2
      )
    );
  } finally {
    getDatabaseHandle().close();
  }
}

main().catch((err) => {
  console.error('Failed to seed LetzBeWell database:', err instanceof Error ? err.message : err);
  process.exit(1);
});
