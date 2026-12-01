import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CmsPageClient } from '@/components/cms/CmsPageClient';
import { getServerCmsPage } from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

interface DynamicCmsPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: DynamicCmsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getServerCmsPage(slug);
  if (!page) {
    return { title: 'Page Not Found' };
  }
  return {
    title: page.title,
    description: page.description || `${page.title} — LetzBeWell a.s.b.l., Luxembourg`,
  };
}

export default async function DynamicCmsPage({ params }: DynamicCmsPageProps) {
  const { slug } = await params;
  const page = await getServerCmsPage(slug);
  if (!page) {
    notFound();
  }
  return <CmsPageClient initialPage={page} />;
}
