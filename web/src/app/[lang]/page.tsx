import Link from 'next/link';
import { connection } from 'next/server';
import { getDictionary } from '@/i18n/dictionaries';
import { localeFrom } from '@/i18n/locale-param';
import { formatDate, formatRupiah } from '@/lib/format';
import { parseIsoDate } from '@/lib/iso-date';
import { getPropertyWithRooms } from '@/lib/rooms';
import styles from './page.module.css';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ moveIn?: string | string[] }>;
};

export default async function HomePage({ params, searchParams }: Props) {
  const locale = await localeFrom(params);
  // the room list is rendered for each request, never once at build time
  await connection();

  const labels = getDictionary(locale).home;
  const moveIn = parseIsoDate((await searchParams).moveIn);
  const data = await getPropertyWithRooms(moveIn).catch((error: unknown) => {
    console.error(error);
    return undefined;
  });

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

  return (
    <main>
      <h1>{property.name}</h1>
      <p className={styles.address}>{property.address}</p>

      {/* a plain GET form: it works without JavaScript, and the result has its own URL */}
      <form className={styles.filter}>
        <label className={styles.field}>
          {labels.moveIn}
          <input type="date" name="moveIn" defaultValue={moveIn} required />
        </label>
        <button type="submit">{labels.search}</button>
        {moveIn && <Link href={`/${locale}`}>{labels.showAll}</Link>}
      </form>

      <h2>
        {moveIn
          ? `${labels.freeFrom} ${formatDate(moveIn, locale)}`
          : labels.rooms}
      </h2>
      {rooms.length === 0 ? (
        <p>{moveIn ? labels.noFreeRooms : labels.noRooms}</p>
      ) : (
        <ul className={styles.rooms}>
          {rooms.map((room) => (
            <li key={room.id}>
              <span className={styles.plate}>
                <span className="sr-only">{labels.room} </span>
                {room.number}
              </span>
              <span>
                <strong>{formatRupiah(room.monthlyPrice, locale)}</strong>{' '}
                <span className={styles.per}>{labels.perMonth}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
