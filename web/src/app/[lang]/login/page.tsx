import type { Metadata } from 'next';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { safeRedirectPath } from '@/lib/safe-redirect';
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
  const { redirect } = await searchParams;

  return (
    <main>
      <h1>{labels.title}</h1>
      {/* checked here on the server, so the form only ever gets a safe path */}
      <LoginForm
        labels={labels}
        redirectTo={safeRedirectPath(redirect, locale)}
      />
    </main>
  );
}
