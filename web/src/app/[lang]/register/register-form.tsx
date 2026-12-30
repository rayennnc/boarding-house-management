'use client';

import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import {
  signUpErrors,
  type SignUpErrors,
  type SignUpField,
} from '@/lib/sign-up-errors';
import { useHydrated } from '@/lib/use-hydrated';
// the same form look as the sign-in page
import formStyles from '../login/login.module.css';
import styles from './register.module.css';

type Props = { labels: Dictionary['register']; redirectTo: string };

const noErrors: SignUpErrors = { fields: {}, form: '' };

export function RegisterForm({ labels, redirectTo }: Props) {
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState(noErrors);
  const formRef = useRef<HTMLFormElement>(null);

  // after a refused attempt, go to the first field that needs fixing
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      ?.focus();
  }, [errors]);

  async function signUp(form: FormData) {
    setPending(true);
    setErrors(noErrors);
    // hidden again, so the browser still recognises a password it can offer to save
    setShowPassword(false);
    try {
      const response = await fetch('/api/auth/sign-up', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password'),
        }),
      });
      if (response.ok) {
        // the API has signed the new user in. a full load renders the next page with the session
        window.location.replace(redirectTo);
        return;
      }
      const body: unknown = await response.json().catch(() => null);
      setErrors(signUpErrors(response.status, body, labels));
    } catch {
      setErrors({ fields: {}, form: labels.failed });
    }
    setPending(false);
  }

  // ties a field to its message for screen readers
  const describe = (field: SignUpField, hintId?: string) => ({
    'aria-invalid': Boolean(errors.fields[field]),
    'aria-describedby':
      [hintId, errors.fields[field] && `${field}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
  });
  const errorOf = (field: SignUpField) =>
    errors.fields[field] && (
      <p id={`${field}-error`} className={styles.fieldError}>
        {errors.fields[field]}
      </p>
    );

  return (
    // method="post": if the form is ever sent without JavaScript, the password goes in the request body, never in the address bar and server logs
    <form
      ref={formRef}
      method="post"
      className={formStyles.form}
      onSubmit={(event) => {
        event.preventDefault();
        void signUp(new FormData(event.currentTarget));
      }}
    >
      <label htmlFor="name">{labels.name}</label>
      <input
        id="name"
        name="name"
        autoComplete="name"
        required
        {...describe('name')}
      />
      {errorOf('name')}

      <label htmlFor="email">{labels.email}</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        required
        {...describe('email')}
      />
      {errorOf('email')}

      <label htmlFor="password">{labels.password}</label>
      <div className={styles.passwordRow}>
        {/* no maxLength or minLength: the API counts code points, the browser does not */}
        <input
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          // while shown as text: no capitals, no corrections, no spell checker reading it
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          {...describe('password', 'password-hint')}
        />
        <button
          type="button"
          className={styles.toggle}
          aria-controls="password"
          onClick={() => setShowPassword((shown) => !shown)}
        >
          {showPassword ? labels.hide : labels.show}
          <span className="sr-only"> {labels.password}</span>
        </button>
      </div>
      <p id="password-hint" className={styles.hint}>
        {labels.passwordHint}
      </p>
      {errorOf('password')}

      <p role="alert" className={formStyles.error}>
        {errors.form}
      </p>
      <button type="submit" disabled={!ready || pending}>
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
