import styles from './Awning.module.css';

/** Enough flaps for a wide screen. Narrower ones show fewer, see --stripes in Awning.module.css. */
const FLAPS = Array.from({ length: 19 }, (_, i) => i);

/** The awning over the shops: striped cloth that slopes towards you, with a row of flaps along its edge. See awningMotion.ts. */
export function Awning() {
  return (
    <div data-awning className={styles.awning} aria-hidden>
      <div data-awning-shade className={styles.shade} />
      <div className={styles.roof} />
      <div className={styles.edge}>
        {FLAPS.map((i) => (
          <span key={i} data-awning-flap className={styles.flap} />
        ))}
      </div>
      <div className={styles.rail} />
    </div>
  );
}
