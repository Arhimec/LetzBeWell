import type { Metadata } from 'next';
import React from 'react';
import {
  Bricolage_Grotesque,
  DM_Sans,
  Inter,
  Lora,
  Merriweather,
  Nunito,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { SiteShell } from '@/components/shell/SiteShell';
import {
  getServerEditorSession,
  getServerNavPages,
  getServerSiteTypography,
} from '@/lib/cms-server';
import { buildSiteTypographyCssVars } from '@/modules/page-cms/domain/typography';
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

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-nunito',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lora',
  display: 'swap',
});

const merriweather = Merriweather({
  subsets: ['latin'],
  variable: '--font-merriweather',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const FONT_CLASS_NAMES = [
  bricolage.variable,
  dmSans.variable,
  plusJakarta.variable,
  nunito.variable,
  inter.variable,
  lora.variable,
  merriweather.variable,
  playfair.variable,
].join(' ');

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
  const [initialEditor, initialNavPages, initialTypography] = await Promise.all([
    getServerEditorSession(),
    getServerNavPages(),
    getServerSiteTypography(),
  ]);

  const rootTypographyStyle = buildSiteTypographyCssVars(
    initialTypography
  ) as React.CSSProperties;

  return (
    <html
      lang="en"
      className={`${FONT_CLASS_NAMES} scroll-smooth`}
      style={rootTypographyStyle}
    >
      <body className="antialiased">
        <SiteShell
          initialEditor={initialEditor}
          initialNavPages={initialNavPages}
          initialTypography={initialTypography}
        >
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
