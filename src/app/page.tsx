import { notFound } from 'next/navigation';
import { CmsPageClient } from '@/components/cms/CmsPageClient';
import { HomeSpotlights } from '@/components/home/HomeSpotlights';
import {
  getServerCmsPage,
  getServerNextOpenEvent,
  getServerProjects,
} from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [page, featuredProjects, nextEvent] = await Promise.all([
    getServerCmsPage('home'),
    getServerProjects({ featured: true }),
    getServerNextOpenEvent(),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <>
      <CmsPageClient initialPage={page} />
      <HomeSpotlights featuredProjects={featuredProjects} nextEvent={nextEvent} />
    </>
  );
}
