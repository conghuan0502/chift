import styles from './Opening.module.css';

/** Holds the place of a card that is being read. The words only show when it takes a while. */
export function Opening({ label, className }: { label: string; className?: string }) {
  return (
    <div className={[styles.opening, 'squared', className].filter(Boolean).join(' ')}>
      <div className={styles.card}>
        <p role="status" className={`${styles.label} sewing`}>
          {label}
        </p>
      </div>
    </div>
  );
}
