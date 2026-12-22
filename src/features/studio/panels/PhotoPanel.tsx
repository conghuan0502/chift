'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/Button';
import { Choice, Range } from '@/components/fields';
import { cardSize, frameFor, frameOf, photoHeight } from '@/features/design/cards';
import { useDesign } from '@/features/design/store';
import type { PhotoCrop } from '@/features/design/types';
import { cropPhoto, PHOTO_MAX_PART, PHOTO_MIN_MM } from '../actions';
import { resizeFromCenter } from '../geometry';
import styles from './panels.module.css';

const CROPS: PhotoCrop[] = ['original', 'square', 'portrait', 'landscape'];

interface PhotoPanelProps {
  onPick: () => void;
  onCrop: () => void;
  /** A file is held over the page. */
  dropping: boolean;
  /** A chosen file is being read. */
  opening: boolean;
  error: string | null;
}

export function PhotoPanel({ onPick, onCrop, dropping, opening, error }: PhotoPanelProps) {
  const t = useTranslations('photoPanel');
  const tStudio = useTranslations('studio');
  const photo = useDesign((s) => s.photo);
  const card = useDesign((s) => s.card);
  const { checkpoint, patchPhoto, setPhoto } = useDesign.getState();
  const size = cardSize(card);

  const setCrop = (crop: PhotoCrop) => {
    if (!photo) return;
    checkpoint();
    patchPhoto(cropPhoto(photo, crop, frameFor(crop, photo.ratio, frameOf(photo))));
  };

  const center = () => {
    if (!photo) return;
    checkpoint();
    patchPhoto({ x: (size.width - photo.width) / 2, y: (size.height - photoHeight(photo)) / 2 });
  };

  return (
    <>
      <div>
        <button type="button" className={styles.upload} data-dropping={dropping || undefined} aria-busy={opening} disabled={opening} onClick={onPick}>
          {photo && <img src={photo.src} alt="" data-mono={photo.mono || undefined} />}
          <span className={styles.uploadText}>
            <strong>{opening ? tStudio('opening') : photo && !photo.sample ? t('change') : t('choose')}</strong>
            <span className={styles.dropHint}>{t('dropHint')}</span>
          </span>
        </button>
        <p className={styles.text}>{t('privacy')}</p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      {photo && (
        <>
          <Range
            label={t('width')}
            display={`${Math.round(photo.width)} × ${Math.round(photoHeight(photo))} mm`}
            min={PHOTO_MIN_MM}
            max={Math.round(size.width * PHOTO_MAX_PART)}
            step={1}
            value={photo.width}
            onStart={checkpoint}
            onChange={(width) => {
              const box = resizeFromCenter({ ...photo, height: photoHeight(photo) }, width);
              patchPhoto({ x: box.x, y: box.y, width: box.width });
            }}
          />
          <div className={styles.crop}>
            <Choice
              legend={t('crop')}
              note={photo.crop === 'free' ? t('crops.free') : undefined}
              options={CROPS.map((value) => ({ value, label: t(`crops.${value}`) }))}
              value={photo.crop}
              onChange={setCrop}
            />
            <Button onClick={onCrop}>{t('adjust')}</Button>
          </div>
          <Choice
            legend={t('printIn')}
            value={photo.mono ? 'mono' : 'color'}
            options={[
              { value: 'mono', label: t('mono') },
              { value: 'color', label: t('color') },
            ]}
            onChange={(value) => {
              checkpoint();
              patchPhoto({ mono: value === 'mono' });
            }}
          />
          <div className={styles.row}>
            <Button onClick={center}>{t('centre')}</Button>
            <Button look="plain" onClick={() => setPhoto(null)}>
              {t('remove')}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
