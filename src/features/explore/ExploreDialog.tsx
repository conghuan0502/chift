'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, type KeyboardEvent, useRef } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { Window } from '@/components/Window';
import { leaveWindow, openWindow } from '@/components/windowMotion';
import { CardArt } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import type { Design } from '@/features/design/types';
import { threadOf } from '@/features/stitch/threads';
import { gsap, useGSAP } from '@/lib/gsap';
import { Flip } from '@/lib/gsapPlugins/flip';
import styles from './ExploreDialog.module.css';
import { type ExploreItem, isShared, pictureOf } from './items';
import { useItemTitle } from './useItemTitle';
import { useStitchCount } from './useStitchCount';

const unique = <T,>(values: T[]) => [...new Set(values)];

function Recipe({ design }: { design: Design }) {
  const t = useTranslations();
  const stitches = useStitchCount(design);
  const { card, photo, patterns } = design;
  const alphabets = unique(patterns.flatMap(({ spec }) => (spec.kind === 'text' ? [spec.alphabet] : [])));
  const threads = unique(patterns.map(({ thread }) => thread));
  return (
    <dl className={styles.recipe}>
      <div>
        <dt>{t('explore.card')}</dt>
        <dd>
          {t(`names.sizes.${card.size}`)}, {t(`names.colors.${card.color}`)}
        </dd>
      </div>
      {photo && (
        <div>
          <dt>{t('explore.photo')}</dt>
          <dd>{t(photo.mono ? 'photoPanel.mono' : 'photoPanel.color')}</dd>
        </div>
      )}
      <div>
        <dt>{t('explore.letters')}</dt>
        <dd>{alphabets.map((id) => t(`names.alphabets.${id}.name`)).join(', ')}</dd>
      </div>
      <div>
        <dt>{t('explore.thread')}</dt>
        <dd>
          <ul>
            {threads.map((code) => (
              <li key={code}>
                <span className={styles.swatch} style={{ background: threadOf(code).hex }} />
                {t('editor.threadNote', { name: t(`names.threads.${code}`), code })}
              </li>
            ))}
          </ul>
        </dd>
      </div>
      <div>
        <dt>{t('explore.stitches')}</dt>
        <dd>{stitches === null ? '…' : t('explore.stitchesNote', { count: stitches })}</dd>
      </div>
    </dl>
  );
}

const ratioOf = (item: ExploreItem) => {
  if (isShared(item)) return item.ratio;
  const { width, height } = cardSize(item.design.card);
  return width / height;
};

interface ExploreDialogProps {
  /** In order, for going to the next one. */
  items: ExploreItem[];
  opened: string | null;
  onOpen: (id: string | null) => void;
  /** The small card on the page, which the large one grows out of. */
  thumbOf: (id: string) => HTMLElement | null;
}

/** One card up close, with everything it is made of. */
export function ExploreDialog({ items, opened, onOpen, thumbOf }: ExploreDialogProps) {
  const t = useTranslations();
  const titleOf = useItemTitle();
  const dialog = useRef<HTMLDialogElement>(null);
  /** The card that is shown now, which may not be the one that was opened. */
  const shown = useRef(opened);
  const index = items.findIndex(({ id }) => id === opened);
  const item = items[index];

  useGSAP(
    () => {
      shown.current = opened;
      const box = dialog.current;
      if (!box || !opened || box.open) return;
      const small = thumbOf(opened)?.querySelector('[data-flip-id]');
      const from = small && Flip.getState(small);
      const thumb = () => (shown.current ? thumbOf(shown.current) : null);
      if (!from) {
        openWindow(box, { from: thumb });
        return;
      }
      const enter = () => {
        Flip.from(from, { targets: box.querySelector('[data-flip-id]'), duration: 0.65, ease: 'power3.inOut', scale: true });
        gsap.from('[data-text]', { x: 24, autoAlpha: 0, duration: 0.5, delay: 0.3, clearProps: 'all' });
      };
      openWindow(box, { from: thumb, enter });
    },
    { scope: dialog, dependencies: [opened] },
  );

  const move = (step: number) => onOpen(items[gsap.utils.wrap(0, items.length, index + step)].id);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step && item) move(step);
  };

  const onClose = () => {
    // Back to the card that was looked at last, which may not be the one that was opened.
    if (opened) thumbOf(opened)?.focus({ preventScroll: true });
    onOpen(null);
  };

  return (
    <Window ref={dialog} size="large" className={styles.dialog} aria-labelledby="design-title" onClose={onClose} onKeyDown={onKeyDown}>
      {item && (
        <div className={styles.layout}>
          <div className={`${styles.table} squared`}>
            <div key={item.id} data-flip-id={item.id} className={styles.face} style={{ '--shape': ratioOf(item) } as CSSProperties}>
              {isShared(item) ? (
                <img src={pictureOf(item)} alt={titleOf(item)} />
              ) : (
                <CardArt design={item.design} label={titleOf(item)} reveal="quick" />
              )}
            </div>
          </div>
          <div className={styles.side}>
            <Button look="plain" className={styles.close} onClick={() => leaveWindow(dialog.current)}>
              {t('common.close')}
            </Button>
            <div data-text className={styles.text}>
              <div aria-live="polite">
                <h2 id="design-title">{titleOf(item)}</h2>
                {isShared(item) ? item.note && <p>{item.note}</p> : <p>{t(`ideas.items.${item.id}.note`)}</p>}
              </div>
              {!isShared(item) && <Recipe design={item.design} />}
              <ButtonLink href={isShared(item) ? '/studio' : { pathname: '/studio', query: { idea: item.id } }}>
                {isShared(item) ? t('common.designCard') : t('explore.use')}
              </ButtonLink>
            </div>
            <div className={styles.browse}>
              <Button onClick={() => move(-1)}>{t('explore.previous')}</Button>
              <Button onClick={() => move(1)}>{t('explore.next')}</Button>
            </div>
          </div>
        </div>
      )}
    </Window>
  );
}
