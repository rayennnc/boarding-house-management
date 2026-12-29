'use client';

import { useState, useSyncExternalStore } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import styles from './login.module.css';

type Props = { labels: Dictionary['login']; redirectTo: string };

// nothing to subscribe to: only the server and browser answers differ
const noUpdates = () => () => {};

export function LoginForm({ labels, redirectTo }: Props) {
  // false in the server's HTML, true once React has taken over the page. until then a submit
  // would skip signIn() below, so the button stays disabled
  const ready = useSyncExternalStore(
    noUpdates,
    () => true,
    () => false,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function signIn(form: FormData) {
    setPending(true);
    setError('');
    try {
      // same origin, so the API's CSRF check passes and its cookie is stored
      const response = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      });
      if (response.ok) {
        // a full load, so the server renders the next page with the new session
        window.location.replace(redirectTo);
        return;
      }
      if (response.status === 429) setError(labels.tooManyAttempts);
      // 400: an email the API will not even look up. same answer as a wrong one
      else if (response.status === 400 || response.status === 401)
        setError(labels.wrongCredentials);
      else setError(labels.failed);
    } catch {
      setError(labels.failed);
    }
    setPending(false);
  }

  return (
    // method="post": if the form is ever sent without JavaScript, the password
    // goes in the request body, never in the address bar and server logs
    <form
      method="post"
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        void signIn(new FormData(event.currentTarget));
      }}
    >
      <label htmlFor="email">{labels.email}</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        required
      />
      <label htmlFor="password">{labels.password}</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <p role="alert" className={styles.error}>
        {error}
      </p>
      <button type="submit" disabled={!ready || pending}>
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
