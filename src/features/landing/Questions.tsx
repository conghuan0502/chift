import { useTranslations } from 'next-intl';
import styles from './Questions.module.css';

const QUESTIONS = ['send', 'beginner', 'time', 'privacy', 'needle', 'accents'] as const;

export function Questions() {
  const t = useTranslations('questions');
  return (
    <section id="questions" className={styles.section} aria-labelledby="questions-title">
      <h2 data-rise id="questions-title">{t('title')}</h2>
      <div>
        {QUESTIONS.map((question) => (
          <details key={question} data-rise className={styles.item} name="questions">
            <summary>{t(`${question}.ask`)}</summary>
            <p>{t(`${question}.answer`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
