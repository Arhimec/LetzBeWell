import { ContactPageClient } from '@/components/contact/ContactPageClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Contact',
  description:
    'Contact LetzBeWell a.s.b.l. in Luxembourg for kids, caregiver, workplace, or community wellbeing collaborations.',
};

export default function ContactPage() {
  return <ContactPageClient />;
}
