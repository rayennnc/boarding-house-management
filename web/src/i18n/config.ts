// next.config.ts imports this file, so it must not import other modules

export const locales = ['id', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'id';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** the same page in another language: /id/login -> /en/login */
export function pathInLocale(pathname: string, locale: Locale): string {
  const [, current = '', ...rest] = pathname.split('/');
  return isLocale(current) ? ['', locale, ...rest].join('/') : `/${locale}`;
}
