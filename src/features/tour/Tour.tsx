'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent, type ReactNode, useRef } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { say } from '@/components/Notice';
import { cardSize } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import { useDesign } from '@/features/design/store';
import { useFeedback } from '@/features/studio/feedback';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { canSkip, TOUR_STEPS } from './steps';
import { bringTourBack, closeTour, skipStep, useTourState } from './store';
import styles from './Tour.module.css';
import type { TourView } from './useTour';

/** A step as a hole that gets its stitch, and the thread that goes on to the next one. */
function Step({ label, note, done, current }: { label: string; note?: string; done: boolean; current: boolean }) {
  const root = useRef<HTMLLIElement>(null);
  const was = useRef(done);
  useGSAP(
    () => {
      const isNew = done && !was.current;
      was.current = done;
      if (!isNew || !canAnimate()) return;
      gsap
        .timeline()
        .from('[data-hole]', { scale: 0.5, duration: 0.45, ease: 'back.out(2.5)', clearProps: 'all' })
        .from('[data-check]', { drawSVG: 0, duration: 0.3, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' }, 0.1)
        .from('[data-thread]', { scaleX: 0, duration: 0.55, ease: 'power2.inOut', clearProps: 'all' }, 0.2);
    },
    { dependencies: [done], scope: root, revertOnUpdate: true },
  );
  return (
    <li ref={root} className={styles.step} data-done={done || undefined} aria-current={current ? 'step' : undefined}>
      <span className={styles.gap} aria-hidden>
        <span data-thread />
      </span>
      <span className={styles.hole} data-hole aria-hidden>
        <CheckIcon />
      </span>
      <span className={styles.label}>{label}</span>
      {note && <span className="visually-hidden">{note}</span>}
    </li>
  );
}

/** Puts the cursor in a field that is about to be shown, with what is in it ready to be replaced. */
function writeIn(id: string) {
  requestAnimationFrame(() => {
    const field = document.getElementById(id);
    if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) {
      field.focus();
      field.select();
    }
  });
}

interface TourProps {
  tour: TourView;
  onPhoto: () => void;
  /** A chosen photo is being read. */
  opening: boolean;
  onAddWords: () => void;
  onStart: (event: MouseEvent) => void;
  /** The card is being checked, or the guide is on its way. */
  starting: boolean;
}

/** The way through a first card. It says one thing at a time and moves on when that is done, wherever it was done. */
export function Tour({ tour, onPhoto, opening, onAddWords, onStart, starting }: TourProps) {
  const t = useTranslations();
  const { step, about, pieces, finished, design } = tour;
  const skipped = useTourState((s) => s.skipped);
  const { putBack } = useFeedback();
  const root = useRef<HTMLElement>(null);
  const text = useRef<HTMLParagraphElement>(null);

  const piece = design.patterns.find(({ id }) => id === pieces[0]);
  const name = piece ? patternName(piece, t) : '';
  const size = cardSize(design.card);
  const says =
    about === 'start'
      ? t('tour.start', {
          width: size.width,
          height: size.height,
          photo: design.photo ? (design.photo.sample ? 'sample' : 'own') : 'none',
          count: design.patterns.length,
        })
      : t(`tour.${about}`, { name });

  // Each new thing to do hops in.
  const said = useRef(says);
  useGSAP(
    () => {
      if (said.current === says) return;
      said.current = says;
      if (canAnimate()) gsap.from(text.current, { y: 7, autoAlpha: 0, duration: 0.35, ease: 'back.out(2.5)', clearProps: 'all' });
    },
    { dependencies: [says], revertOnUpdate: true },
  );

  // It never hides the strip, because that would take the focus away from it.
  useGSAP(() => {
    if (canAnimate()) gsap.from(root.current, { opacity: 0, duration: 0.35, clearProps: 'all' });
  });

  /** For when the button that was pressed goes away, so the keyboard keeps its place. */
  const holdFocus = () => root.current?.focus({ preventScroll: true });

  const write = () => {
    useDesign.getState().select(pieces[0]);
    writeIn('words');
  };
  const actions: Record<typeof about, ReactNode> = {
    photo: (
      <Button look="solid" busy={opening} onClick={onPhoto}>
        {t('tour.choosePhoto')}
      </Button>
    ),
    sampleWords: (
      <Button look="solid" onClick={write}>
        {t('tour.write')}
      </Button>
    ),
    blankWords: (
      <Button look="solid" onClick={write}>
        {t('tour.write')}
      </Button>
    ),
    nothing: (
      <Button look="solid" onClick={onAddWords}>
        {t('stitchPanel.addWords')}
      </Button>
    ),
    offCard: (
      <Button
        look="solid"
        onClick={() => {
          holdFocus();
          if (piece) void putBack(piece);
        }}
      >
        {t('checkDialog.putBack')}
      </Button>
    ),
    // Taking hold of a piece shows its handles, and the arrow keys work at once.
    layout: pieces.length > 0 && (
      <Button look="solid" onClick={() => document.querySelector<SVGElement>(`[data-piece="${CSS.escape(pieces[0])}"]`)?.focus()}>
        {t('tour.pick')}
      </Button>
    ),
    picked: null,
    start: (
      <ButtonLink href="/studio/guide" onClick={onStart} busy={starting}>
        {t('studio.start')}
      </ButtonLink>
    ),
  };

  const close = () => {
    closeTour();
    say({ text: t('tour.closed'), action: { label: t('tour.reopen'), onAct: bringTourBack } });
    document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
  };

  return (
    <section ref={root} id="tour" className={styles.tour} aria-label={t('tour.label')} tabIndex={-1} data-about={about}>
      <ol className={styles.steps}>
        {TOUR_STEPS.map((id) => {
          const done = finished.includes(id);
          const isSkipped = !done && id !== step && skipped.includes(id);
          return <Step key={id} label={t(`tour.steps.${id}`)} note={done ? t('tour.done') : isSkipped ? t('tour.skipped') : undefined} done={done} current={id === step} />;
        })}
      </ol>
      <p ref={text} role="status" className={styles.text} data-alone={actions[about] ? undefined : ''}>
        {says}
      </p>
      <div className={styles.actions}>
        {actions[about]}
        {canSkip(step, design) && (
          <Button
            look="plain"
            onClick={() => {
              holdFocus();
              skipStep(step);
            }}
          >
            {t('tour.skip')}
          </Button>
        )}
      </div>
      <button type="button" className={styles.close} aria-label={t('tour.close')} title={t('tour.close')} onClick={close}>
        <CloseIcon />
      </button>
    </section>
  );
}
