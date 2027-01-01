import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RoomPlate } from '@/components/room-plate';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { getMyBookings, type Booking } from '@/lib/bookings';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import { getProperty } from '@/lib/rooms';
import { authPath } from '@/lib/safe-redirect';
import styles from './bookings.module.css';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeFrom(params);
  return { title: getDictionary(locale).bookings.title };
}

const over: Booking['status'][] = ['ended', 'expired', 'cancelled'];

export default async function BookingsPage({ params }: Props) {
  const locale = await localeFrom(params);
  const { bookings: labels, home } = getDictionary(locale);
  const mine = await getMyBookings();
  if (mine.state === 'signed-out') {
    redirect(authPath('login', locale, `/${locale}/bookings`));
  }
  const title = <h1>{labels.title}</h1>;
  const unavailable = (
    <main>
      {title}
      <p role="alert">{labels.unavailable}</p>
    </main>
  );
  if (mine.state === 'not-tenant') {
    return (
      <main>
        {title}
        <p>{labels.notTenant}</p>
      </main>
    );
  }
  if (mine.state === 'unavailable') return unavailable;
  if (mine.bookings.length === 0) {
    return (
      <main>
        {title}
        <p>{labels.empty}</p>
        <p>
          <Link href={`/${locale}`}>{labels.seeRooms}</Link>
        </p>
      </main>
    );
  }

  // hold deadlines are shown on the property's clock
  const property = await getProperty().catch((error: unknown) => {
    console.error(error);
    return undefined;
  });
  if (!property) return unavailable;

  return (
    <main>
      {title}
      <ul className={styles.list}>
        {mine.bookings.map((booking) => {
          const isOver = over.includes(booking.status);
          return (
            <li key={booking.id}>
              <div className={styles.head}>
                <RoomPlate
                  number={booking.roomNumber}
                  label={home.room}
                  muted={isOver}
                />
                <p
                  className={
                    isOver ? `${styles.status} ${styles.over}` : styles.status
                  }
                >
                  <strong>{labels.status[booking.status]}</strong>
                  {booking.status === 'pending' && booking.holdExpiresAt && (
                    <span className={styles.deadline}>
                      {' '}
                      {labels.until}{' '}
                      <time dateTime={booking.holdExpiresAt}>
                        {formatDateTime(
                          booking.holdExpiresAt,
                          locale,
                          property.timezone,
                        )}
                      </time>
                    </span>
                  )}
                </p>
              </div>
              <dl className={styles.facts}>
                <dt>{labels.moveIn}</dt>
                <dd>{formatDate(booking.moveIn, locale)}</dd>
                <dt>{labels.monthly}</dt>
                <dd>{formatRupiah(booking.monthlyPrice, locale)}</dd>
                <dt>{labels.deposit}</dt>
                <dd>{formatRupiah(booking.depositAmount, locale)}</dd>
              </dl>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
