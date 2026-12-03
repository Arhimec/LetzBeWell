import type { Metadata } from 'next';
import React from 'react';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import '@fontsource-variable/inter';
import '@fontsource-variable/lora';
import '@fontsource-variable/merriweather';
import '@fontsource-variable/nunito';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/plus-jakarta-sans';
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
      className={`${bricolage.variable} ${dmSans.variable} scroll-smooth`}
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
