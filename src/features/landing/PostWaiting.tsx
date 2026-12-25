import type { Platform } from './posts';
import styles from './PostWaiting.module.css';

const HEART = [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '];
const PLAY = ['##    ', '####  ', '######', '######', '####  ', '##    '];

/** The crosses of a small pattern, on a grid of 10. */
const crossesOf = (rows: string[]) =>
  rows.flatMap((row, y) => [...row].map((cell, x) => (cell === '#' ? `M${x * 10 + 2} ${y * 10 + 2}l6 6m0-6l-6 6` : ''))).join('');

const HEART_CROSSES = crossesOf(HEART);
const PLAY_CROSSES = crossesOf(PLAY);

function Sewn({ crosses, viewBox }: { crosses: string; viewBox: string }) {
  return (
    <svg className={styles.sewn} viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d={crosses} />
    </svg>
  );
}

/** What is in the frame until the post itself is there, or instead of it when it is not coming: the bare layout of its platform, sewn. */
export function Waiting({ platform, href, label, busy }: { platform: Platform; href: string; label: string; busy: boolean }) {
  return (
    <div data-waiting className={`${styles.waiting} ${styles[platform]} ${busy ? 'sewing' : ''}`}>
      <div className={styles.layout} aria-hidden>
        {platform === 'TikTok' && (
          <>
            <Sewn crosses={PLAY_CROSSES} viewBox="0 0 60 60" />
            <div className={styles.rail}>
              <i />
              <i />
              <i />
            </div>
          </>
        )}
        {platform === 'Instagram' && (
          <>
            <div className={styles.head}>
              <i />
              <b />
            </div>
            <div className={styles.photo}>
              <Sewn crosses={HEART_CROSSES} viewBox="0 0 70 60" />
            </div>
          </>
        )}
        {platform === 'Threads' && (
          <>
            <i />
            <div className={styles.words}>
              <b />
              <b />
              <b />
              <b />
              <b />
            </div>
          </>
        )}
      </div>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    </div>
  );
}
