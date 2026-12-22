import { useTranslations } from 'next-intl';
import styles from './ThreadsLink.module.css';
import { THREADS_PROFILE } from './threadsProfile';

/** A link to the Threads profile, with a loose piece of thread under the name. */
export function ThreadsLink() {
  const t = useTranslations('maker');
  const name = `@${THREADS_PROFILE.name}`;
  return (
    <a
      data-maker="threads"
      className={styles.link}
      href={`https://www.threads.com/${name}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${t('threads')} ${name}`}
    >
      <span className={styles.lead}>{t('threads')}</span>
      <span className={styles.name}>
        <span data-maker="name">{name}</span>
        <svg viewBox="0 0 200 18" fill="none" strokeLinecap="round" aria-hidden>
          <path data-maker="thread" d="M2 10C24 3 46 4 70 9s44 6 60 0c11-4 10-9 3-8s-8 12 6 13c18 1 38-3 59-8" />
        </svg>
      </span>
    </a>
  );
}
