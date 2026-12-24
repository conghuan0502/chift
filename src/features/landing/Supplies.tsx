import Image from 'next/image';
import { useTranslations } from 'next-intl';
import styles from './Supplies.module.css';

const SUPPLIES = ['card', 'print', 'cotton', 'needle', 'tools'] as const;

export function Supplies() {
  const t = useTranslations('supplies');
  return (
    <section className={styles.section} aria-labelledby="supplies-title">
      <div className={styles.photo}>
        <Image
          src="/photos/supplies.webp"
          alt={t('photoAlt')}
          fill
          sizes="(max-width: 820px) 100vw, 50vw"
        />
      </div>
      <div className={styles.text}>
        <h2 data-rise id="supplies-title">{t('title')}</h2>
        <dl>
          {SUPPLIES.map((item) => (
            <div key={item} data-rise>
              <dt>{t(`${item}.name`)}</dt>
              <dd>{t(`${item}.why`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
