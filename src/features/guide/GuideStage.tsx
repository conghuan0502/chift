'use client';

import { useTranslations } from 'next-intl';
import { type Ref, useRef } from 'react';
import { IconButton } from '@/components/Button';
import { MinusIcon, NeedleIcon, PlusIcon, WholeIcon } from '@/components/icons';
import { CardBase, PatternArt, PhotoArt, placeOf } from '@/features/design/CardArt';
import { cardSize, photoHeight } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import type { Design, Pattern } from '@/features/design/types';
import { HolesArt } from '@/features/stitch/HolesArt';
import { useChart } from '@/features/stitch/useChart';
import { type Box, rotatePoint } from '@/features/studio/geometry';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import '@/lib/gsapPlugins/physics2d';
import { Burst } from './Burst';
import { middleOf } from './camera';
import styles from './Guide.module.css';
import { OPEN_HOLES, SewStage, type SewStageHandle } from './SewStage';
import type { GuideStep } from './steps';
import { useCamera } from './useCamera';
import { currentRun } from './usePlayer';

export type StageView = 'close' | 'card';

const MARGIN_MM = 12;
const CLOSE_UP_STITCHES = 22;
const SMALLEST_VIEW_STITCHES = 7;

interface GuideStageProps {
  ref: Ref<SewStageHandle>;
  design: Design;
  steps: GuideStep[];
  index: number;
  /** Which steps are finished, also when they come later. */
  done: boolean[];
  /** Half stitches sewn in the current pattern. Null until its controls are ready. */
  count: number | null;
  view: StageView;
}

function OpenHoles({ pattern, ...look }: { pattern: Pattern; size?: number; color?: string; halo?: boolean }) {
  const chart = useChart(pattern.spec);
  return (
    chart && (
      <g transform={placeOf(pattern, chart.grid)}>
        <HolesArt grid={chart.grid} {...look} />
      </g>
    )
  );
}

/** Lines from the card edges to the photo. */
function PhotoMeasures({ photo }: { photo: Box }) {
  const middleX = photo.x + photo.width / 2;
  const middleY = photo.y + photo.height / 2;
  return (
    <g className={styles.measures}>
      {photo.x >= 6 && (
        <>
          <path data-draw d={`M0 ${middleY}H${photo.x}`} />
          <text data-appear x={photo.x / 2} y={middleY - 2.5}>{`${Math.round(photo.x)}`}</text>
        </>
      )}
      {photo.y >= 6 && (
        <>
          <path data-draw d={`M${middleX} 0V${photo.y}`} />
          <text data-appear x={middleX + 7} y={photo.y / 2 + 1.5}>{`${Math.round(photo.y)}`}</text>
        </>
      )}
    </g>
  );
}

/** The cut line and the size of the card. */
function CardMeasures({ width, height }: { width: number; height: number }) {
  return (
    <g className={styles.measures}>
      <path data-draw d={`M0 0H${width}V${height}H0Z`} fill="none" />
      <text data-appear x={width / 2} y={-3.5}>{`${Math.round(width)}`}</text>
      <text data-appear transform={`translate(-3.5 ${height / 2}) rotate(-90)`}>{`${Math.round(height)}`}</text>
    </g>
  );
}

function Sewing({ ref, pattern, count }: { ref: Ref<SewStageHandle>; pattern: Pattern; count: number | null }) {
  const chart = useChart(pattern.spec);
  if (!chart || count === null) return <OpenHoles pattern={pattern} {...OPEN_HOLES} />;
  return <SewStage ref={ref} pattern={pattern} chart={chart} count={Math.min(count, chart.paths.total)} />;
}

const NOTHING = { kind: 'text', text: '', alphabet: 'plain', height: 0 } as const;

/** The card as it should look at the current step. New layers settle in from above. */
export function GuideStage({ ref, design, steps, index, done, count, view }: GuideStageProps) {
  const t = useTranslations();
  const svg = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGGElement>(null);
  const shownStep = useRef(index);
  const { card, photo, patterns } = design;
  const { width, height } = cardSize(card);
  const step = steps[index];
  const reached = (id: string) => steps.findIndex((s) => s.id === id) <= index;

  const sewing = step.kind === 'sew' ? step.pattern : null;
  const chart = useChart(sewing?.spec ?? NOTHING);

  const whole = { x: -MARGIN_MM, y: -MARGIN_MM, width: width + MARGIN_MM * 2, height: height + MARGIN_MM * 2 };
  let base = whole;
  let focus = middleOf(whole);
  // Up close the card is turned, so rows always run from left to right.
  let turn = { angle: 0, x: 0, y: 0 };
  if (sewing && chart && count !== null && count < chart.paths.total) {
    const run = chart.sequence.runs[currentRun(chart, count)];
    const patternMiddle = { x: sewing.x + (chart.grid.cols * sewing.cell) / 2, y: sewing.y + (chart.grid.rows * sewing.cell) / 2 };
    focus = { x: sewing.x + (run.col + run.length / 2) * sewing.cell, y: sewing.y + (run.row + 0.5) * sewing.cell };
    if (view === 'close') {
      const size = Math.max(CLOSE_UP_STITCHES, run.length + 8) * sewing.cell;
      base = { x: focus.x - size / 2, y: focus.y - size / 2, width: size, height: size };
      if (sewing.angle) {
        const origin = rotatePoint({ x: 0, y: 0 }, patternMiddle, -sewing.angle);
        turn = { angle: -sewing.angle, ...origin };
      }
    } else if (sewing.angle) {
      focus = rotatePoint(focus, patternMiddle, sewing.angle);
    }
  }
  const isWhole = base === whole;
  const camera = useCamera({
    svg,
    base,
    focus,
    limits: { min: SMALLEST_VIEW_STITCHES * (sewing?.cell ?? 2), max: isWhole ? whole.width : Math.max(whole.width, whole.height) },
    card: { width, height },
    margin: turn.angle ? Math.max(width, height) / 2 : 0,
    // A finished pattern is shown whole again.
    view: `${step.id} ${view} ${isWhole}`,
    enabled: sewing !== null,
  });

  const scene = useRef<SVGGElement>(null);
  const pose = useRef<typeof turn | null>(null);
  useGSAP(() => {
    const show = () => {
      const { x, y, angle } = pose.current!;
      scene.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
    };
    if (pose.current && canAnimate()) {
      gsap.to(pose.current, { ...turn, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: show });
    } else {
      gsap.killTweensOf(pose.current);
      pose.current = turn;
      show();
    }
  }, [turn.angle, turn.x, turn.y]);

  useGSAP(
    () => {
      const moved = shownStep.current !== index;
      shownStep.current = index;
      if (!moved || !canAnimate()) return;
      // First the new layer lands, then its lines are drawn or its holes are pierced.
      const timeline = gsap.timeline();
      if (layer.current) timeline.from(layer.current, { y: -14, autoAlpha: 0, duration: 0.7, clearProps: 'all' });
      const has = (selector: string) => svg.current?.querySelector(selector);
      if (step.kind === 'lines') {
        timeline.from('[data-grid-line]', { drawSVG: 0, duration: 0.9, ease: 'power2.inOut', stagger: { amount: 0.7 }, clearProps: 'strokeDasharray,strokeDashoffset' });
      }
      if (has('[data-draw]')) {
        timeline
          .from('[data-draw]', { drawSVG: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.15, clearProps: 'strokeDasharray,strokeDashoffset' }, layer.current ? '-=0.15' : 0)
          .from('[data-appear]', { autoAlpha: 0, duration: 0.3, stagger: 0.15, clearProps: 'all' }, '-=0.4');
      }
      if (has('[data-pierce]')) timeline.from('[data-pierce]', { attr: { width: 0 }, duration: 1.6, ease: 'none' }, '-=0.1');
      if (has('[data-burst]')) {
        // Waits until the view has pulled back from the last stitches.
        const { random } = gsap.utils;
        timeline.to(
          '[data-burst]',
          {
            duration: 2.2,
            ease: 'none',
            physics2D: {
              velocity: () => random(90, 190),
              angle: (_: number, cross: SVGElement) => (cross.dataset.burst === 'left' ? random(-160, -110) : random(-70, -20)),
              gravity: 190,
            },
            rotation: () => random(-300, 300),
            stagger: { amount: 0.25, from: 'random' },
          },
          0.45,
        );
        timeline.set('[data-burst]', { visibility: 'visible' }, 0.45);
        timeline.to('[data-burst]', { opacity: 0, duration: 0.6, ease: 'none' }, 2);
      }
    },
    { dependencies: [index], scope: svg },
  );

  return (
    <div className={`${styles.stage} squared`}>
      <svg ref={svg} viewBox={camera.initialViewBox} {...camera.handlers} data-zoomable={sewing ? '' : undefined} role="img" aria-label={t('guide.stageLabel', { title: step.title })}>
        <g ref={scene}>
          {step.kind === 'finish' && <Burst patterns={patterns} width={width} height={height} />}
          <rect className={styles.shadow} width={width} height={height} rx="0.8" />
          <CardBase card={card} />
          {/* The finished card first, so it is clear what all of this is for. */}
          {step.kind === 'supplies' && (
            <>
              {photo && <PhotoArt photo={photo} />}
              {patterns.map((pattern) => (
                <PatternArt key={pattern.id} pattern={pattern} />
              ))}
            </>
          )}
          {photo && reached('photo') && (
            <g ref={step.kind === 'photo' ? layer : undefined}>
              <PhotoArt photo={photo} />
              {step.kind === 'photo' && <PhotoMeasures photo={{ ...photo, height: photoHeight(photo) }} />}
            </g>
          )}
          {step.kind === 'card' && <CardMeasures width={width} height={height} />}
          {step.kind === 'holes' && (
            <g ref={layer}>
              <rect width={width} height={height} fill="#fff" fillOpacity="0.8" stroke="#a9a3a0" strokeWidth="0.3" />
              {patterns.map((pattern) => (
                <OpenHoles key={pattern.id} pattern={pattern} color="#c9c3c0" />
              ))}
              <clipPath id="pierced">
                <rect data-pierce x={-MARGIN_MM} y={-height} width={width * 2} height={height * 3} />
              </clipPath>
              <g clipPath="url(#pierced)">
                {patterns.map((pattern) => (
                  <OpenHoles key={pattern.id} pattern={pattern} />
                ))}
              </g>
            </g>
          )}
          {steps.map((item, i) => {
            if (item.kind !== 'sew' || !reached('holes') || step.kind === 'holes') return null;
            if (i !== index && (i < index || done[i])) return <PatternArt key={item.id} pattern={item.pattern} />;
            if (i > index) return <OpenHoles key={item.id} pattern={item.pattern} {...OPEN_HOLES} />;
            return <Sewing key={item.id} ref={ref} pattern={item.pattern} count={count} />;
          })}
        </g>
      </svg>
      {sewing && (
        <>
          <p className={styles.caption}>{patternName(sewing, t)}</p>
          <div className={styles.zoom} role="group" aria-label={t('guide.zoom')}>
            {camera.isFree && (
              <IconButton look="plain" tipSide="top" label={t(isWhole ? 'guide.showWhole' : 'guide.backToNeedle')} onClick={camera.reset}>
                {isWhole ? <WholeIcon /> : <NeedleIcon />}
              </IconButton>
            )}
            <IconButton look="plain" tipSide="top" label={t('guide.zoomOut')} onClick={camera.zoomOut} disabled={!camera.canZoomOut}>
              <MinusIcon />
            </IconButton>
            <IconButton look="plain" tipSide="top" label={t('guide.zoomIn')} onClick={camera.zoomIn} disabled={!camera.canZoomIn}>
              <PlusIcon />
            </IconButton>
          </div>
        </>
      )}
    </div>
  );
}
