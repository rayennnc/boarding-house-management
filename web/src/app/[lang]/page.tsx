import Link from 'next/link';
import { connection } from 'next/server';
import { RoomPlate } from '@/components/room-plate';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { getCurrentUser } from '@/lib/current-user';
import { formatRupiah } from '@/lib/format';
import { getPropertyWithRooms } from '@/lib/rooms';
import styles from './page.module.css';

type Props = { params: Promise<{ lang: string }> };

export default async function HomePage({ params }: Props) {
  const locale = await localeFrom(params);
  // the room list is rendered for each request, never once at build time
  await connection();

  const labels = getDictionary(locale).home;
  const [data, user] = await Promise.all([
    getPropertyWithRooms().catch((error: unknown) => {
      console.error(error);
      return undefined;
    }),
    getCurrentUser(),
  ]);

  if (!data) {
    return (
      <main>
        <p role={data === undefined ? 'alert' : undefined}>
          {data === null ? labels.noProperty : labels.unavailable}
        </p>
      </main>
    );
  }
  const { property, rooms } = data;
  // an owner cannot book (PRD US3). a visitor gets the button and signs in on the way
  const canBook = user?.role !== 'owner';

  return (
    <main>
      <h1>{property.name}</h1>
      <p className={styles.address}>{property.address}</p>

      <h2>{labels.rooms}</h2>
      {rooms.length === 0 ? (
        <p>{labels.noRooms}</p>
      ) : (
        <ul className={styles.rooms}>
          {rooms.map((room) => (
            <li key={room.id}>
              <RoomPlate
                number={room.number}
                label={labels.room}
                muted={!room.available}
              />
              <span className={styles.details}>
                <span>
                  <strong>{formatRupiah(room.monthlyPrice, locale)}</strong>{' '}
                  <span className={styles.per}>{labels.perMonth}</span>
                </span>
                <span
                  className={
                    room.available
                      ? styles.state
                      : `${styles.state} ${styles.taken}`
                  }
                >
                  {room.available ? labels.available : labels.taken}
                </span>
              </span>
              {room.available && canBook && (
                <Link
                  href={`/${locale}/bookings/new?room=${room.id}`}
                  className={styles.book}
                >
                  {labels.book}
                  <span className="sr-only">
                    {' '}
                    {labels.room} {room.number}
                  </span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
