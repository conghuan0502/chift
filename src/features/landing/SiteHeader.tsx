'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Link } from '@/i18n/navigation';
import { ChartPreview } from '@/features/stitch/ChartPreview';
import { threadOf } from '@/features/stitch/threads';
import { SECTIONS } from './sections';
import styles from './SiteHeader.module.css';
import { useMenuMotion } from './useMenuMotion';

export function SiteHeader() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  useMenuMotion(panel, open);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const isOutside = (target: EventTarget | null) => target instanceof Node && !header.current?.contains(target);
    const onPointer = (event: PointerEvent) => isOutside(event.target) && close();
    const onFocus = (event: FocusEvent) => isOutside(event.target) && close();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      toggle.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header ref={header} className={styles.header}>
      <Link href="/" className={styles.brand} aria-label={t('common.home')}>
        <span className={styles.mark} style={{ color: threadOf('3325').hex }}>
          <ChartPreview className={styles.heart} spec={{ kind: 'motif', motif: 'heart' }} color={threadOf('3325').hex} />
        </span>
        <span className={styles.name}>Chift</span>
      </Link>

      <div className={styles.end}>
        <LanguageSwitcher />
        <button
          ref={toggle}
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((was) => !was)}
        >
          {t('nav.menu')}
        </button>
      </div>

      <nav ref={panel} id="site-menu" aria-label={t('nav.main')} className={styles.panel}>
        <ul>
          {SECTIONS.map(({ href, name }) => (
            <li key={href}>
              <Link href={href} onClick={() => setOpen(false)}>
                {t(`nav.${name}`)}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/studio">{t('common.designCard')}</Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
