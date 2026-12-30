import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { authPath, safeRedirectPath } from '@/lib/safe-redirect';
import { LoginForm } from './login-form';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<Props, 'params'>): Promise<Metadata> {
  const locale = await localeFrom(params);
  return { title: getDictionary(locale).login.title };
}

export default async function LoginPage({ params, searchParams }: Props) {
  const locale = await localeFrom(params);
  const labels = getDictionary(locale).login;
  // checked here on the server, so the form and the link only ever get a safe path
  const redirectTo = safeRedirectPath((await searchParams).redirect, locale);

  return (
    <main>
      <h1>{labels.title}</h1>
      <LoginForm labels={labels} redirectTo={redirectTo} />
      <p>
        {labels.noAccount}{' '}
        <Link href={authPath('register', locale, redirectTo)}>
          {labels.register}
        </Link>
      </p>
    </main>
  );
}
