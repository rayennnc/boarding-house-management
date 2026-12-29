import { notFound } from 'next/navigation';
import { isLocale, type Locale } from './config';

/** the language from the [lang] part of the URL; anything else is a 404 */
export async function localeFrom(
  params: Promise<{ lang: string }>,
): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
