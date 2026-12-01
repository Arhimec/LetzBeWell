import { getDatabaseHandle } from '@/db/client';
import { createPageCmsServices } from '@/modules/page-cms';

async function main() {
  try {
    const { seedInitialPages } = createPageCmsServices();
    const { seededSlugs } = await seedInitialPages();
    if (seededSlugs.length === 0) {
      console.log('Core CMS pages already exist — nothing overwritten.');
    } else {
      console.log(`Seeded core CMS pages: ${seededSlugs.join(', ')}`);
    }
  } finally {
    getDatabaseHandle().close();
  }
}

main().catch((err) => {
  console.error('Failed to seed CMS pages:', err instanceof Error ? err.message : err);
  process.exit(1);
});
