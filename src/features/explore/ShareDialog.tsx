'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, type RefObject, useId, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { Window } from '@/components/Window';
import { leaveWindow } from '@/components/windowMotion';
import { type LoadedPhoto, PhotoError, type PhotoErrorCode, readPhoto } from '@/features/studio/upload';
import { NAME_LIMIT, NOTE_LIMIT } from './items';
import styles from './ShareDialog.module.css';
import { StitchedHeart } from './StitchedHeart';

type Status = 'writing' | 'sending' | 'sent';
type Problem = PhotoErrorCode | 'full' | 'dailyLimit' | 'offline' | 'noPicture';

interface ShareDialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  onClosed?: () => void;
  /** Names the page behind this window when that is not the Explore page, which is then linked to as well. */
  backLabel?: string;
}

/** Sends in a picture of a finished card. */
export function ShareDialog({ ref, onClosed, backLabel }: ShareDialogProps) {
  const t = useTranslations();
  const id = useId();
  const [picture, setPicture] = useState<LoadedPhoto | null>(null);
  const [status, setStatus] = useState<Status>('writing');
  const [problem, setProblem] = useState<Problem | null>(null);
  const [name, setName] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const choose = async (chosen: File | undefined) => {
    if (!chosen) return;
    setProblem(null);
    try {
      setPicture(await readPhoto(chosen));
    } catch (error) {
      setProblem(error instanceof PhotoError ? error.code : 'unknown');
    }
  };

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'sending') return;
    if (!picture) {
      setProblem('noPicture');
      file.current?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    setStatus('sending');
    setProblem(null);
    try {
      data.set('picture', await (await fetch(picture.src)).blob(), 'card.jpg');
      const response = await fetch('/api/cards', { method: 'POST', body: data });
      if (response.ok) {
        setPicture(null);
        setName('');
        setStatus('sent');
        return;
      }
      const { error } = (await response.json()) as { error?: string };
      setProblem(error === 'notImage' || error === 'full' || error === 'dailyLimit' ? error : 'offline');
    } catch {
      setProblem('offline');
    }
    setStatus('writing');
  };

  const close = () => leaveWindow(ref.current);

  const explain = (code: Problem) =>
    code === 'full' || code === 'dailyLimit' || code === 'offline' || code === 'noPicture' ? t(`shareCard.errors.${code}`) : t(`photoErrors.${code}`);

  return (
    <Window
      ref={ref}
      data-flip-id="share-card"
      aria-labelledby={`${id}-title`}
      // What was typed stays when the window is closed by accident. A sent card starts over.
      onClose={() => {
        if (status === 'sent') setStatus('writing');
        onClosed?.();
      }}
    >
      {status === 'sent' ? (
        <div className={styles.sent} role="status">
          <StitchedHeart className={styles.heart} />
          <h2 id={`${id}-title`}>{t('shareCard.sentTitle')}</h2>
          <p>{t('shareCard.sentText')}</p>
          <div className={styles.after}>
            <Button look="solid" onClick={close}>
              {backLabel ?? t('shareCard.back')}
            </Button>
            {backLabel && (
              <ButtonLink look="outline" href="/explore">
                {t('guide.seeExplore')}
              </ButtonLink>
            )}
          </div>
        </div>
      ) : (
        <form className={styles.form} onSubmit={send}>
          <div className={styles.top}>
            <h2 id={`${id}-title`}>{t('shareCard.title')}</h2>
            <Button look="plain" onClick={close}>
              {t('common.close')}
            </Button>
          </div>
          <p>{t('shareCard.lead')}</p>

          <label
            className={`${styles.picture} squared`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void choose(event.dataTransfer.files[0]);
            }}
          >
            <input
              ref={file}
              type="file"
              accept="image/*"
              className="visually-hidden"
              aria-describedby={problem ? `${id}-problem` : undefined}
              onChange={(event) => {
                void choose(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            {picture && <img src={picture.src} alt={t('shareCard.preview')} />}
            <span className={styles.choose}>{t(picture ? 'photoPanel.change' : 'shareCard.choose')}</span>
          </label>

          <div className={styles.field}>
            <label htmlFor={`${id}-name`}>{t('shareCard.name')}</label>
            <input
              id={`${id}-name`}
              name="name"
              maxLength={NAME_LIMIT}
              autoComplete="given-name"
              aria-describedby={`${id}-maker`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <p id={`${id}-maker`} className={styles.terms}>
              {t('shareCard.shownAs', { maker: name.trim() ? t('explore.madeBy', { name: name.trim() }) : t('explore.madeBySomeone') })}
            </p>
          </div>
          <div className={styles.field}>
            <label htmlFor={`${id}-note`}>{t('shareCard.note')}</label>
            <textarea id={`${id}-note`} name="note" rows={2} maxLength={NOTE_LIMIT} />
          </div>

          <p className={styles.terms}>{t('shareCard.terms')}</p>
          <p id={`${id}-problem`} role="alert" className={styles.problem}>
            {problem && explain(problem)}
          </p>
          <Button type="submit" look="solid" disabled={status === 'sending'}>
            {t(status === 'sending' ? 'shareCard.sending' : 'shareCard.send')}
          </Button>
        </form>
      )}
    </Window>
  );
}
