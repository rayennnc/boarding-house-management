'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { locales, pathInLocale, type Locale } from '@/i18n/config';
import styles from './site-header.module.css';

// each language is named in itself, so its readers can find it
const names: Record<Locale, string> = { id: 'Indonesia', en: 'English' };

type Props = { current: Locale; label: string };

export function LanguageSwitcher({ current, label }: Props) {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  return (
    <nav aria-label={label} className={styles.languages}>
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`${pathInLocale(pathname, locale)}${query ? `?${query}` : ''}`}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current ? 'true' : undefined}
        >
          {names[locale]}
        </Link>
      ))}
    </nav>
  );
}
