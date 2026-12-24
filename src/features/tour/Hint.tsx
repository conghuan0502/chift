'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/Button';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Hint.module.css';

/** One short tip with a point towards the button it is about. It never takes the focus. */
export function Hint({ text, points, onClose }: { text: string; points: 'up' | 'down'; onClose: () => void }) {
  const t = useTranslations('tour');
  const box = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (canAnimate()) gsap.from(box.current, { y: points === 'up' ? 10 : -10, autoAlpha: 0, duration: 0.4, ease: 'back.out(1.8)', clearProps: 'all' });
  });
  return (
    <div ref={box} className={styles.hint} data-points={points}>
      <p>{text}</p>
      <Button look="plain" className={styles.close} onClick={onClose}>
        {t('gotIt')}
      </Button>
    </div>
  );
}
