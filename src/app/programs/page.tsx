import { ProgramsPageClient } from '@/components/programs/ProgramsPageClient';
import { isBeneficiaryGroup } from '@/components/programs/inquiry-basket';
import { getServerPrograms } from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Programs',
  description:
    'Browse LetzBeWell wellbeing programs for kids, parents & caregivers, workplaces, and communities across Luxembourg.',
};

interface ProgramsPageProps {
  searchParams: Promise<{ group?: string }>;
}

export default async function ProgramsPage({ searchParams }: ProgramsPageProps) {
  const [programs, resolvedParams] = await Promise.all([getServerPrograms(), searchParams]);
  const initialGroup = isBeneficiaryGroup(resolvedParams.group) ? resolvedParams.group : 'kids';

  return <ProgramsPageClient initialPrograms={programs} initialGroup={initialGroup} />;
}
