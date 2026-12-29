import type { Locale } from '../i18n/config';

const numberLocale: Record<Locale, string> = { id: 'id-ID', en: 'en-US' };

/** money is whole rupiah (PRD section 5) */
export function formatRupiah(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocale[locale], {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** a YYYY-MM-DD date written out, without shifting it into another time zone */
export function formatDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale[locale], {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
