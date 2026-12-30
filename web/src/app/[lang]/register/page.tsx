import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { authPath, safeRedirectPath } from '@/lib/safe-redirect';
import { RegisterForm } from './register-form';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ redirect: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<Props, 'params'>): Promise<Metadata> {
  const locale = await localeFrom(params);
  return { title: getDictionary(locale).register.title };
}

export default async function RegisterPage({ params, searchParams }: Props) {
  const locale = await localeFrom(params);
  const labels = getDictionary(locale).register;
  // the same return address rule as the sign-in page
  const redirectTo = safeRedirectPath((await searchParams).redirect, locale);

  return (
    <main>
      <h1>{labels.title}</h1>
      <RegisterForm labels={labels} redirectTo={redirectTo} />
      <p>
        {labels.haveAccount}{' '}
        <Link href={authPath('login', locale, redirectTo)}>
          {labels.signIn}
        </Link>
      </p>
    </main>
  );
}
