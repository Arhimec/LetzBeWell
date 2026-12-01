import { ProjectsPageClient } from '@/components/projects/ProjectsPageClient';
import { getServerProjects } from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Projects',
  description:
    'Active, completed, and upcoming LetzBeWell wellbeing initiatives and photo galleries across Luxembourg.',
};

export default async function ProjectsPage() {
  const projects = await getServerProjects();
  return <ProjectsPageClient initialProjects={projects} />;
}
