'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Choice } from '@/components/fields';
import { ChartPreview } from '@/features/stitch/ChartPreview';
import { MOTIF_GROUP_IDS, MOTIF_GROUPS, type MotifGroup, type MotifId, motifGrid } from '@/features/stitch/motifs';
import { threadOf } from '@/features/stitch/threads';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { addMotif } from '../actions';
import styles from './panels.module.css';

const RED = threadOf('321').hex;

/** Shapes with many stitches get a larger tile, so they can be recognised. */
function tileOf(id: MotifId) {
  const { cols, rows } = motifGrid(id);
  if (cols > 40 && cols > rows * 1.5) return rows > 15 ? 'banner' : 'strip';
  return cols > 15 || rows > 20 ? 'large' : undefined;
}

interface ShapePickerProps {
  group: MotifGroup;
  onGroup: (group: MotifGroup) => void;
}

export function ShapePicker({ group, onGroup }: ShapePickerProps) {
  const t = useTranslations();
  const list = useRef<HTMLUListElement>(null);
  const shownGroup = useRef(group);
  /** The shape under the pointer, which is sewn as a preview. */
  const [pointed, setPointed] = useState<MotifId | null>(null);

  useGSAP(
    () => {
      if (shownGroup.current === group) return;
      shownGroup.current = group;
      if (!list.current || !canAnimate()) return;
      // Laid out from the top left, each a little askew before it settles.
      const { distribute, random } = gsap.utils;
      gsap.from(list.current.children, {
        y: 16,
        scale: 0.86,
        rotation: () => random(-7, 7, 1),
        autoAlpha: 0,
        duration: 0.45,
        ease: 'back.out(1.6)',
        delay: distribute({ amount: 0.22, grid: 'auto', from: 'start' }),
        clearProps: 'all',
      });
    },
    { dependencies: [group], revertOnUpdate: true },
  );

  return (
    <section>
      <Choice<MotifGroup>
        legend={t('stitchPanel.addShape')}
        look="grid"
        value={group}
        options={MOTIF_GROUP_IDS.map((id) => ({ value: id, label: t(`stitchPanel.groups.${id}`) }))}
        onChange={onGroup}
      />
      <ul ref={list} className={styles.motifs}>
        {MOTIF_GROUPS[group].map((id) => {
          const name = t(`names.motifs.${id}`);
          return (
            <li key={id} data-tile={tileOf(id)}>
              <button
                type="button"
                className={styles.motif}
                aria-label={t('stitchPanel.addMotif', { name: name.toLowerCase() })}
                data-tip={name}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed(id)}
                onPointerLeave={() => setPointed(null)}
                onClick={() => void addMotif(id)}
              >
                <ChartPreview centered spec={{ kind: 'motif', motif: id }} color={RED} reveal={pointed === id ? 'quick' : undefined} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
