import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { getCurrentUser } from '@/lib/current-user';
import { LanguageSwitcher } from './language-switcher';
import { SignOutButton } from './sign-out-button';
import styles from './site-header.module.css';

export async function SiteHeader({ locale }: { locale: Locale }) {
  const labels = getDictionary(locale).header;
  const user = await getCurrentUser();

  return (
    <header className={styles.header}>
      <Link href={`/${locale}`} className={styles.brand}>
        Kost Booking
      </Link>
      {/* useSearchParams needs a Suspense boundary on pages built ahead of time */}
      <Suspense>
        <LanguageSwitcher current={locale} label={labels.languageLabel} />
      </Suspense>
      {user ? (
        <div className={styles.account}>
          {user.role === 'tenant' && (
            <Link href={`/${locale}/bookings`}>{labels.myBookings}</Link>
          )}
          <span className={styles.user}>{user.name}</span>
          <SignOutButton home={`/${locale}`} label={labels.signOut} />
        </div>
      ) : (
        <Link href={`/${locale}/login`} className={styles.account}>
          {labels.signIn}
        </Link>
      )}
    </header>
  );
}
