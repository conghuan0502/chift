'use client';

import { useTranslations } from 'next-intl';
import { startTransition, useState, useTransition } from 'react';
import { approve, remove, takeDown } from '@/app/[locale]/review/actions';
import { Button } from '@/components/Button';
import { say } from '@/components/Notice';
import type { SharedCard } from '@/features/explore/items';
import styles from './ReviewCard.module.css';

interface ReviewCardProps {
  card: SharedCard;
  folder: 'waiting' | 'shown';
}

/** A card somebody sent, with what the owner can do about it. */
export function ReviewCard({ card: { id, name, note, ratio }, folder }: ReviewCardProps) {
  const t = useTranslations('review');
  const common = useTranslations('common');
  const [busy, start] = useTransition();
  /** Nothing brings a deleted card back, so that is asked first. */
  const [asking, setAsking] = useState(false);
  const [asked, setAsked] = useState(false);

  const act = (work: (id: string) => Promise<boolean>, said: string, back?: (id: string) => Promise<boolean>) =>
    start(async () => {
      try {
        // Not signed in any more: the page shows the password field by itself.
        if (!(await work(id))) return;
      } catch {
        say({ text: t('failed') });
        return;
      }
      // By then this card is in the other list, so it cannot do this itself any more.
      const undo = () =>
        startTransition(async () => {
          await back!(id).catch(() => say({ text: t('failed') }));
        });
      say({ text: said, action: back && { label: common('undo'), onAct: undo } });
    });

  const ask = (open: boolean) => {
    setAsking(open);
    setAsked(true);
  };

  return (
    <li className={styles.card}>
      <a className={styles.picture} href={`/api/review/${folder}/${id}`} target="_blank" aria-label={t('full', { name: name || t('nameless') })}>
        <img src={`/api/review/${folder}/${id}`} alt="" width={Math.round(600 * ratio)} height={600} loading="lazy" />
      </a>
      <div className={styles.words}>
        <h2 data-nameless={!name || undefined}>{name || t('nameless')}</h2>
        {note && <p>{note}</p>}
      </div>
      {folder === 'shown' ? (
        <div className={styles.actions}>
          <Button busy={busy} onClick={() => act(takeDown, t('takenDown'), approve)}>
            {t('takeDown')}
          </Button>
        </div>
      ) : asking ? (
        <div className={styles.actions} role="group" aria-label={t('confirmRemove')}>
          <Button look="solid" busy={busy} onClick={() => act(remove, t('removed'))}>
            {t('confirmRemove')}
          </Button>
          <Button autoFocus look="plain" onClick={() => ask(false)}>
            {t('keep')}
          </Button>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button look="solid" busy={busy} onClick={() => act(approve, t('approved'), takeDown)}>
            {t('approve')}
          </Button>
          <Button autoFocus={asked} look="plain" disabled={busy} onClick={() => ask(true)}>
            {t('remove')}
          </Button>
        </div>
      )}
    </li>
  );
}
