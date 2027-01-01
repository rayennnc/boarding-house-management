import styles from './room-plate.module.css';

type Props = {
  number: string;
  /** read out before the number, such as "Room" */
  label: string;
  /** for a room that is taken, or a booking that is over */
  muted?: boolean;
};

/** a room number drawn as its door plate */
export function RoomPlate({ number, label, muted = false }: Props) {
  return (
    <span className={muted ? `${styles.plate} ${styles.muted}` : styles.plate}>
      <span className="sr-only">{label} </span>
      {number}
    </span>
  );
}
