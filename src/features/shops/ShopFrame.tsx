'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import styles from './ShopFrame.module.css';
import { profileFrame } from './shop';

/** The Instagram profile of a shop as it is today. Nothing is asked of Instagram until it is close to the screen. */
export function ShopFrame({ instagram, name }: { instagram: string; name: string }) {
  const t = useTranslations('shops');
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: '60%' },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className={styles.frame} data-loaded={loaded || undefined}>
      {near && instagram && (
        <iframe
          src={profileFrame(instagram)}
          title={t('frame', { name })}
          scrolling="no"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoaded(true)}
        />
      )}
      <div className={instagram ? `${styles.waiting} sewing` : styles.waiting} aria-hidden>
        <i />
        <b />
        <span />
      </div>
    </div>
  );
}
