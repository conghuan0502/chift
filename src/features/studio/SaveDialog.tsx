'use client';

import { useTranslations } from 'next-intl';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { leaveWindow } from '@/components/windowMotion';
import { cardSize } from '@/features/design/cards';
import { useDesign } from '@/features/design/store';
import { downloadFile, drawPicture } from './exportPicture';
import styles from './StudioDialogs.module.css';

const FILE_NAME = 'chift-card.png';

type Picture = { file: File; url: string };

/** Shows the finished picture before it is downloaded or shared. */
export function SaveDialog({ svgRef, onClose }: { svgRef: RefObject<SVGSVGElement | null>; onClose: () => void }) {
  const t = useTranslations('saveDialog');
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { width, height } = cardSize(useDesign((s) => s.card));

  useEffect(() => {
    let current = true;
    let url: string | null = null;
    setFailed(false);
    const svg = svgRef.current;
    const drawing = svg ? drawPicture(svg, cardSize(useDesign.getState().card)) : Promise.reject(new Error('No card to draw.'));
    drawing.then(
      (blob) => {
        if (!current) return;
        url = URL.createObjectURL(blob);
        setPicture({ file: new File([blob], FILE_NAME, { type: 'image/png' }), url });
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
      // A download that has just started still reads from this address.
      if (url) setTimeout(URL.revokeObjectURL, 10_000, url);
    };
  }, [svgRef, attempt]);

  const canShare = picture !== null && (navigator.canShare?.({ files: [picture.file] }) ?? false);

  const share = async () => {
    if (!picture) return;
    try {
      await navigator.share({ files: [picture.file] });
    } catch {
      // Closing the share window is reported as an error too. The download is still there.
    }
  };

  return (
    <Dialog ref={dialog} title={t('title')} onClose={onClose}>
      <p className={styles.text}>{t('text')}</p>
      <div className={`${styles.picture} squared`} style={{ aspectRatio: `${width} / ${Math.min(height, width)}` }}>
        {picture && <img src={picture.url} alt={t('preview')} />}
      </div>
      <p role="status" className={styles.status} data-failed={failed || undefined}>
        {failed ? t('failed') : !picture ? t('preparing') : downloaded ? t('downloaded', { file: FILE_NAME }) : ''}
      </p>
      <div className={styles.actions}>
        {canShare ? <Button onClick={share}>{t('share')}</Button> : <Button onClick={() => leaveWindow(dialog.current)}>{t('close')}</Button>}
        {failed ? (
          <Button look="solid" onClick={() => setAttempt(attempt + 1)}>
            {t('retry')}
          </Button>
        ) : (
          <Button
            look="solid"
            disabled={!picture}
            onClick={() => {
              if (!picture) return;
              downloadFile(picture.url, FILE_NAME);
              setDownloaded(true);
            }}
          >
            {t('download')}
          </Button>
        )}
      </div>
    </Dialog>
  );
}
