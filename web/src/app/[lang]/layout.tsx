import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import { localeFrom } from '@/i18n/locale-param';
import '../globals.css';

export const metadata: Metadata = {
  title: { default: 'Kost Booking', template: '%s · Kost Booking' },
};

type Props = {
  children: ReactNode;
  params: Promise<{ lang: string }>;
};

export default async function RootLayout({ children, params }: Props) {
  const locale = await localeFrom(params);

  return (
    <html lang={locale}>
      <body>
        <SiteHeader locale={locale} />
        {children}
      </body>
    </html>
  );
}
