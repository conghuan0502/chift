'use client';

import { useTranslations } from 'next-intl';
import { useDeferredValue, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Choice, Range } from '@/components/fields';
import { CardArt } from '@/features/design/CardArt';
import { CROP_RATIOS, frameFor, frameOf, photoHeight } from '@/features/design/cards';
import { type CropFrame, maxZoom, zoomFrame, zoomOf } from '@/features/design/crop';
import { useDesign, useDesignValue } from '@/features/design/store';
import type { Photo, PhotoCrop } from '@/features/design/types';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { cropPhoto } from '../actions';
import { CropFrameEditor } from './CropFrameEditor';
import styles from './CropDialog.module.css';

const CROPS: PhotoCrop[] = ['original', 'free', 'square', 'portrait', 'landscape'];

/** Chooses which part of the photo is kept. The card changes only when the crop is applied. */
export function CropDialog({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const design = useDesignValue();
  const [crop, setCrop] = useState(photo.crop);
  const [frame, setFrame] = useState(() => frameOf(photo));
  /** The frame on its way to a new shape. */
  const glide = useRef<{ tween: gsap.core.Tween; target: CropFrame } | null>(null);
  const stopGlide = () => {
    glide.current?.tween.kill();
    glide.current = null;
  };

  const cropped = cropPhoto(photo, crop, frame);
  // The preview may lag a little behind, so the frame keeps up with the pointer.
  const preview = useDeferredValue(cropped);

  const { contextSafe } = useGSAP(
    () => {
      const box = dialog.current;
      if (!box || box.open) return;
      box.showModal();
      if (!canAnimate()) return;
      gsap
        .timeline({ defaults: { duration: 0.45 } })
        .from('[data-stage]', { scale: 0.94, autoAlpha: 0, clearProps: 'all' })
        .from('[data-tools] > *', { y: 14, autoAlpha: 0, stagger: 0.04, clearProps: 'all' }, 0.08);
    },
    { scope: dialog },
  );

  const change = (next: CropFrame, resized: boolean) => {
    stopGlide();
    setFrame(next);
    if (resized && crop === 'original') setCrop('free');
  };

  /** Slides the frame to its new shape, so it is clear which part of the photo it lands on. */
  const changeShape = contextSafe((next: PhotoCrop) => {
    setCrop(next);
    stopGlide();
    if (next === 'free') return;
    const target = frameFor(next, photo.ratio, frame);
    if (!canAnimate()) {
      setFrame(target);
      return;
    }
    const moving = { ...frame };
    const tween = gsap.to(moving, {
      ...target,
      duration: 0.4,
      onUpdate: () => setFrame({ ...moving }),
      onComplete: () => {
        glide.current = null;
        setFrame(target);
      },
    });
    glide.current = { tween, target };
  });

  const apply = () => {
    // A frame that is still sliding counts as arrived.
    const final = glide.current?.target ?? frame;
    stopGlide();
    const { checkpoint, patchPhoto } = useDesign.getState();
    checkpoint();
    patchPhoto(cropPhoto(photo, crop, final));
    dialog.current?.close();
  };

  const zoom = zoomOf(frame);
  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="crop-title" onClose={onClose}>
      <div className={styles.layout}>
        <div className={styles.table}>
          <div data-stage className={styles.stage}>
            <CropFrameEditor photo={photo} frame={frame} keepShape={CROP_RATIOS[crop] !== undefined} onChange={change} />
          </div>
        </div>
        <div data-tools className={styles.tools}>
          <div>
            <h2 id="crop-title" className={styles.title}>
              {t('cropDialog.title')}
            </h2>
            <p className={styles.help}>{t('cropDialog.help')}</p>
          </div>
          <Choice
            legend={t('cropDialog.shape')}
            value={crop}
            options={CROPS.map((value) => ({ value, label: t(`photoPanel.crops.${value}`) }))}
            onChange={changeShape}
          />
          <Range
            label={t('cropDialog.zoom')}
            display={`${Math.round(zoom * 100)}%`}
            min={1}
            max={maxZoom(frame)}
            step={0.01}
            value={zoom}
            onChange={(value) => change(zoomFrame(frame, value), true)}
          />
          <div className={styles.preview}>
            <CardArt design={{ ...design, photo: preview }} label={t('cropDialog.preview')} className={styles.card} />
            <p>
              {t('cropDialog.onCard')}
              <span>{`${Math.round(cropped.width)} × ${Math.round(photoHeight(cropped))} mm`}</span>
            </p>
          </div>
          <div className={styles.actions}>
            <Button onClick={() => dialog.current?.close()}>{t('cropDialog.cancel')}</Button>
            <Button look="solid" onClick={apply}>
              {t('cropDialog.apply')}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
