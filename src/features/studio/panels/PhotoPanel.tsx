'use client';

import { useTranslations } from 'next-intl';
import { IconButton } from '@/components/Button';
import { Choice, Range } from '@/components/fields';
import { CentreIcon, ColorIcon, CropIcon, FrameIcon, MonoIcon, RemoveIcon } from '@/components/icons';
import { cardSize, frameFor, frameOf, photoHeight } from '@/features/design/cards';
import { useDesign } from '@/features/design/store';
import type { PhotoCrop } from '@/features/design/types';
import { centrePhoto, cropPhoto, PHOTO_MAX_PART, PHOTO_MIN_MM } from '../actions';
import { useFeedback } from '../feedback';
import { resizeFromCenter } from '../geometry';
import styles from './panels.module.css';

const CROPS: PhotoCrop[] = ['original', 'square', 'portrait', 'landscape'];
/** A little off the real proportions, so tall and wide are easy to tell apart. The whole photo has its own. */
const SHAPES: Partial<Record<PhotoCrop, number>> = { square: 1, portrait: 0.7, landscape: 1.42 };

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
  const { checkpoint, patchPhoto } = useDesign.getState();
  const { removePhoto } = useFeedback();
  const size = cardSize(card);

  const setCrop = (crop: PhotoCrop) => {
    if (!photo) return;
    checkpoint();
    patchPhoto(cropPhoto(photo, crop, frameFor(crop, photo.ratio, frameOf(photo))));
  };

  return (
    <>
      <div>
        <button type="button" className={opening ? `${styles.upload} sewing` : styles.upload} data-dropping={dropping || undefined} aria-busy={opening} disabled={opening} onClick={onPick}>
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
          <div role="group" aria-label={tStudio('bar.label', { name: tStudio('tabs.photo') })} className={styles.row}>
            <IconButton label={t('adjust')} aria-haspopup="dialog" onClick={onCrop}>
              <CropIcon />
            </IconButton>
            <IconButton label={t('centre')} onClick={centrePhoto}>
              <CentreIcon />
            </IconButton>
            <IconButton label={t('remove')} onClick={removePhoto}>
              <RemoveIcon />
            </IconButton>
          </div>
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
          <Choice
            legend={t('crop')}
            look="shapes"
            note={photo.crop === 'free' ? t('crops.free') : undefined}
            options={CROPS.map((value) => ({
              value,
              label: t(`crops.${value}`),
              preview: <FrameIcon ratio={SHAPES[value] ?? photo.ratio} picture={value === 'original'} />,
            }))}
            value={photo.crop}
            onChange={setCrop}
          />
          <Choice
            legend={t('printIn')}
            value={photo.mono ? 'mono' : 'color'}
            options={[
              { value: 'mono', label: t('mono'), preview: <MonoIcon /> },
              { value: 'color', label: t('color'), preview: <ColorIcon /> },
            ]}
            onChange={(value) => {
              checkpoint();
              patchPhoto({ mono: value === 'mono' });
            }}
          />
        </>
      )}
    </>
  );
}
