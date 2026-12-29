'use client';

import styles from './site-header.module.css';

type Props = { home: string; label: string };

export function SignOutButton({ home, label }: Props) {
  async function signOut() {
    // on a network error the reload below still shows the true state
    await fetch('/api/auth/sign-out', { method: 'POST' }).catch(() => null);
    // a full load, so every part rendered on the server forgets the user
    window.location.assign(home);
  }

  return (
    <button
      type="button"
      className={styles.signOut}
      onClick={() => void signOut()}
    >
      {label}
    </button>
  );
}
