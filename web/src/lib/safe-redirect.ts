import { isLocale, type Locale } from '../i18n/config';

// the areas a sign-in may return to (PRD US2). a new protected area is added here
const allowedPath = /^\/(bookings|invoices)(\/|$)/;

// only used to parse a path: nothing is ever sent to it
const base = 'http://app.invalid';

/**
 * where to go after signing in: the ?redirect= path if it is a local path in an allowed area,
 * otherwise the home page. the result always starts with /{locale}, so it cannot leave the site.
 */
export function safeRedirectPath(
  value: string | string[] | undefined,
  locale: Locale,
): string {
  const home = `/${locale}`;
  if (typeof value !== 'string' || !value.startsWith('/')) return home;

  // the URL parser resolves "..", "%2e%2e" and backslashes the way a browser would
  const url = new URL(value, base);
  if (url.origin !== base) return home;

  const [, first = '', ...rest] = url.pathname.split('/');
  const path = isLocale(first) ? `/${rest.join('/')}` : url.pathname;
  return allowedPath.test(path) ? `${home}${path}${url.search}` : home;
}

/** a link between sign-in and sign-up that keeps the page to return to */
export function authPath(
  page: 'login' | 'register',
  locale: Locale,
  redirectTo: string,
): string {
  const path = `/${locale}/${page}`;
  // both go home without the parameter, so home needs none
  return redirectTo === `/${locale}`
    ? path
    : `${path}?redirect=${encodeURIComponent(redirectTo)}`;
}
