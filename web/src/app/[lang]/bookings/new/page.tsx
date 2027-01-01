import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { RoomPlate } from '@/components/room-plate';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { getMyBookings } from '@/lib/bookings';
import { formatDate, formatRupiah } from '@/lib/format';
import { getPropertyWithRooms } from '@/lib/rooms';
import { authPath } from '@/lib/safe-redirect';
import { BookingForm } from './booking-form';
import styles from './booking-form.module.css';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ room?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<Props, 'params'>): Promise<Metadata> {
  const locale = await localeFrom(params);
  return { title: getDictionary(locale).booking.title };
}

export default async function NewBookingPage({ params, searchParams }: Props) {
  const locale = await localeFrom(params);
  const { booking: labels, home } = getDictionary(locale);
  const { room: roomId } = await searchParams;

  const bookingsPath = `/${locale}/bookings`;
  const here =
    typeof roomId === 'string'
      ? `${bookingsPath}/new?room=${encodeURIComponent(roomId)}`
      : `${bookingsPath}/new`;
  const loginPath = authPath('login', locale, here);

  const mine = await getMyBookings();
  if (mine.state === 'signed-out') redirect(loginPath);

  // why there is no form: the message, and where to go from here
  const refuse = (message: string, seeBookings = false) => (
    <main>
      <h1>{labels.title}</h1>
      <p>{message}</p>
      <p>
        {seeBookings ? (
          <Link href={bookingsPath}>{labels.seeBookings}</Link>
        ) : (
          <Link href={`/${locale}`}>{labels.backToRooms}</Link>
        )}
      </p>
    </main>
  );

  if (mine.state === 'not-tenant') return refuse(labels.notTenant);
  if (mine.state === 'unavailable') return refuse(labels.unavailable);
  // one pending booking per account (PRD US3): say so before a date is chosen
  if (mine.bookings.some((booking) => booking.status === 'pending')) {
    return refuse(labels.alreadyHolding, true);
  }

  const data = await getPropertyWithRooms().catch((error: unknown) => {
    console.error(error);
    return undefined;
  });
  if (data === undefined) return refuse(labels.unavailable);
  const room = data?.rooms.find((candidate) => candidate.id === roomId);
  if (!data || !room?.available) return refuse(labels.notAvailable);
  const { property } = data;

  return (
    <main>
      <h1>{labels.title}</h1>
      <div className={styles.room}>
        <RoomPlate number={room.number} label={home.room} />
        <span>
          <strong>{formatRupiah(room.monthlyPrice, locale)}</strong>{' '}
          <span className={styles.per}>{home.perMonth}</span>
        </span>
      </div>
      <BookingForm
        labels={labels}
        roomId={room.id}
        from={property.moveInFrom}
        until={property.moveInUntil}
        windowText={`${labels.windowFrom} ${formatDate(property.moveInFrom, locale)} ${labels.windowUntil} ${formatDate(property.moveInUntil, locale)}.`}
        loginPath={loginPath}
        bookingsPath={bookingsPath}
      />
    </main>
  );
}
