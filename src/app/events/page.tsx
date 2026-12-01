import { EventsPageClient } from '@/components/events/EventsPageClient';
import { getServerEvents } from '@/lib/cms-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Events',
  description:
    'Upcoming LetzBeWell workshops, caregiver circles, workplace labs, and community fairs in Luxembourg.',
};

export default async function EventsPage() {
  const events = await getServerEvents();
  return <EventsPageClient initialEvents={events} />;
}
