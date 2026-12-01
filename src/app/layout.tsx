import type { Metadata } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { SiteShell } from '@/components/shell/SiteShell';
import { getServerEditorSession, getServerNavPages } from '@/lib/cms-server';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bricolage',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    default: 'LetzBeWell — Wellbeing & Education Nonprofit in Luxembourg',
    template: '%s | LetzBeWell Luxembourg',
  },
  description:
    'Cultivating emotional resilience and everyday wellbeing for children, parents, caregivers, and workplaces across Luxembourg.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [initialEditor, initialNavPages] = await Promise.all([
    getServerEditorSession(),
    getServerNavPages(),
  ]);

  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable} scroll-smooth`}>
      <body className="antialiased">
        <SiteShell initialEditor={initialEditor} initialNavPages={initialNavPages}>
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
