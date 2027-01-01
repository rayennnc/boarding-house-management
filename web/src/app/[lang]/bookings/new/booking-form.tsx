'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import { bookingError, type BookingError } from '@/lib/booking-errors';
import { useHydrated } from '@/lib/use-hydrated';
// the same form look as the sign-in page
import formStyles from '../../login/login.module.css';
import styles from './booking-form.module.css';

type Props = {
  labels: Dictionary['booking'];
  roomId: string;
  /** the move-in window the API sent, YYYY-MM-DD, and the same said in words */
  from: string;
  until: string;
  windowText: string;
  loginPath: string;
  bookingsPath: string;
};

export function BookingForm({
  labels,
  roomId,
  from,
  until,
  windowText,
  loginPath,
  bookingsPath,
}: Props) {
  const ready = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<BookingError>();

  async function book(form: FormData) {
    setPending(true);
    setError(undefined);
    try {
      // the tenant is the session's: the body only says which room and from when
      const response = await fetch(`/api/bookings`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ roomId, moveIn: form.get('moveIn') }),
      });
      if (response.ok) {
        window.location.replace(bookingsPath);
        return;
      }
      // the session has ended: sign in again and come back to this form (PRD US2)
      if (response.status === 401) {
        window.location.replace(loginPath);
        return;
      }
      const body: unknown = await response.json().catch(() => null);
      setError(bookingError(response.status, body, labels));
    } catch {
      setError({ message: labels.errors.failed, seeBookings: false });
    }
    setPending(false);
  }

  return (
    <form
      method="post"
      className={formStyles.form}
      onSubmit={(event) => {
        event.preventDefault();
        void book(new FormData(event.currentTarget));
      }}
    >
      <label htmlFor="moveIn">{labels.moveIn}</label>
      {/* min and max only guide: the API decides */}
      <input
        id="moveIn"
        name="moveIn"
        type="date"
        min={from}
        max={until}
        required
        aria-describedby="moveIn-window hold-note"
      />
      <p id="moveIn-window" className={styles.hint}>
        {windowText}
      </p>
      <p id="hold-note" className={styles.hint}>
        {labels.holdNote}
      </p>
      <p role="alert" className={formStyles.error}>
        {error?.message}{' '}
        {error?.seeBookings && (
          <Link href={bookingsPath}>{labels.seeBookings}</Link>
        )}
      </p>
      <button type="submit" disabled={!ready || pending}>
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
