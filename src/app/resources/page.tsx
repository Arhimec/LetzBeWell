import { ResourcesPageClient } from '@/components/resources/ResourcesPageClient';
import { getServerResources } from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Resources',
  description:
    'Educational articles, downloadable PDF toolkits, curated Luxembourg support links, and visual guides from LetzBeWell.',
};

export default async function ResourcesPage() {
  const resources = await getServerResources();
  return <ResourcesPageClient initialResources={resources} />;
}
