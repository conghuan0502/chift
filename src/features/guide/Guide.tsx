'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { DownloadIcon } from '@/components/icons';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { dismiss, Notice, say } from '@/components/Notice';
import { Opening } from '@/components/Opening';
import { Wordmark } from '@/components/Wordmark';
import { SaveStatus } from '@/features/design/SaveStatus';
import { useDesign, useDesignValue } from '@/features/design/store';
import { useSavedDesign } from '@/features/design/useSavedDesign';
import { cardSize } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import type { Pattern } from '@/features/design/types';
import { useChart } from '@/features/stitch/useChart';
import { ShareDialog } from '@/features/explore/ShareDialog';
import { finishTour } from '@/features/tour/store';
import { Ending } from './Ending';
import { GuideStage, type StageView } from './GuideStage';
import styles from './Guide.module.css';
import { drawNote, holeSheetPdf } from './holeSheetPdf';
import { HoleSheetStep } from './HoleSheetStep';
import { linePagePdf } from './linePage';
import { PageButton } from './PageButton';
import { pageFor, photoPagePdf } from './photoPage';
import { PrintSheet } from './PrintSheet';
import { savePdf } from './savePdf';
import { SewControls } from './SewControls';
import type { SewStageHandle } from './SewStage';
import { StepBar } from './StepBar';
import { isDone, LINE_MEASURED, planSteps, resumeAt, sewnIn } from './steps';
import { StepThread } from './StepThread';
import { Supplies } from './Supplies';
import { useHoleSheet } from './useHoleSheet';

export function Guide() {
  const t = useTranslations('guide');
  // Runs before the design is read, so the first step already knows which hints were seen.
  useEffect(finishTour, []);
  if (useSavedDesign()) return <GuideContent />;
  return (
    <div className={styles.guide}>
      <Opening className={styles.loading} label={t('loading')} />
    </div>
  );
}

function GuideContent() {
  const t = useTranslations();
  const design = useDesignValue();
  const steps = useMemo(() => planSteps(design, t), [design, t]);
  const [index, setIndex] = useState(() => resumeAt(steps, useDesign.getState()));
  /** Half stitches in the current pattern. Null until its controls are ready. */
  const [sewing, setSewing] = useState<{ count: number; total: number } | null>(null);
  const sewn = useDesign((s) => s.sewn);
  const made = useDesign((s) => s.made);
  const setMade = useDesign((s) => s.setMade);
  const list = useRef<HTMLOListElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const before = useRef<number[] | null>(null);
  const [view, setView] = useState<StageView>('close');
  const stage = useRef<SewStageHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const step = steps[Math.min(index, steps.length - 1)];
  const progress = useMemo(() => ({ sewn, made }), [sewn, made]);
  const done = steps.map((item) => isDone(item, progress));
  const parts = steps.map((_, i) => (done[i] ? 1 : i === index && sewing ? sewing.count / sewing.total : 0));

  // Someone who comes back is told that this is not the beginning.
  const resumed = useRef(index);
  useEffect(() => {
    if (resumed.current) say({ text: t('guide.resumed', { step: resumed.current + 1, total: steps.length }) });
    // Only once, on arrival.
  }, []);

  // The list opens at their step, as soon as its controls make it long enough to scroll.
  const isFilled = step.kind !== 'sew' || sewing !== null;
  const isPlaced = useRef(false);
  useEffect(() => {
    if (isPlaced.current || !isFilled) return;
    isPlaced.current = true;
    if (index > 0) list.current?.children[index].scrollIntoView();
  }, [isFilled, index]);

  const shareDialog = useRef<HTMLDialogElement>(null);
  const openShare = () => {
    const box = shareDialog.current;
    if (!box || box.open) return;
    box.showModal();
    if (canAnimate()) gsap.from(box, { y: 24, autoAlpha: 0, duration: 0.4, clearProps: 'all' });
  };

  const holeSheet = useHoleSheet(design);
  const { sheet, failed, retry } = holeSheet;
  /** What the buttons for the sheet do. They stay in use when it failed, to say so and try again. */
  const sheetButton = (act: () => void) => ({
    busy: !sheet && !failed,
    disabled: sheet?.holes.length === 0,
    onClick: failed ? () => say({ text: t('guide.sheetFailed'), action: { label: t('guide.tryAgain'), onAct: retry } }) : act,
  });
  const size = cardSize(design.card);
  const note = [t('guide.testLine'), t('guide.sheetSize', size)];

  const downloadSheet = () => {
    if (!sheet) return;
    const file = `chift-hole-sheet-${size.width}x${size.height}mm.pdf`;
    savePdf(holeSheetPdf(sheet, drawNote(note)), file);
    say({ text: t('guide.downloaded', { file }) });
  };

  const onCount = useCallback((count: number, total: number) => setSewing({ count, total }), []);

  const goTo = (target: number, focusTitle = true) => {
    // What was offered belongs to the step that is left.
    dismiss();
    before.current = [...(list.current?.children ?? [])].map((item) => item.getBoundingClientRect().top);
    setSewing(null);
    setIndex(target);
    // The step bar keeps its focus, unless the button that was pressed is about to go.
    if (focusTitle || target === 0 || target === steps.length - 1) {
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
  };

  /** Going on means this step is finished, unless something in it is clearly still open. */
  const goOn = () => {
    const goBack = { label: t('guide.goBack'), onAct: () => goTo(index) };
    if (step.kind === 'holes' && sheet?.holes.length && !made.includes(LINE_MEASURED)) {
      goTo(index + 1, false);
      say({ text: t('guide.measureFirst'), action: goBack });
    } else if (step.kind === 'sew' && !done[index]) {
      goTo(index + 1, false);
      say({ text: t('guide.unfinished', { name: patternName(step.pattern, t) }), action: goBack });
    } else {
      if (step.kind !== 'sew') setMade(step.id, true);
      goTo(index + 1, false);
    }
  };

  const restart = () => {
    const before = progress;
    useDesign.setState({ sewn: {}, made: [] });
    goTo(0);
    say({
      text: t('guide.restarted'),
      action: {
        label: t('common.undo'),
        onAct: () => {
          useDesign.setState(before);
          goTo(steps.length - 1);
        },
      },
    });
  };

  // The titles slide from where they were to where they are now, and the new step fills in between them.
  useGSAP(
    () => {
      const tops = before.current;
      const items = [...(list.current?.children ?? [])];
      if (!tops || !scroller.current) return;
      before.current = null;
      gsap.killTweensOf(items);
      gsap.set(items, { clearProps: 'transform' });
      const title = items[index].getBoundingClientRect().top - scroller.current.getBoundingClientRect().top;
      scroller.current.scrollTop += title;
      if (!canAnimate()) return;
      const moves = items.map((item, i) => tops[i] - item.getBoundingClientRect().top);
      gsap.fromTo(items, { y: (i) => moves[i] }, { y: 0, duration: 0.5, clearProps: 'transform' });
      gsap.from('[data-body] > *', { y: 10, autoAlpha: 0, duration: 0.4, delay: 0.12, stagger: 0.05, clearProps: 'all' });
    },
    { dependencies: [index], scope: list },
  );

  return (
    <>
      <div className={styles.guide}>
        <header className={styles.header}>
          <div className={styles.home}>
            <Wordmark />
            <SaveStatus className={styles.saved} />
          </div>
          <div className={styles.actions}>
            <LanguageSwitcher />
            <Button look="plain" className={styles.print} {...sheetButton(() => window.print())}>
              {t('guide.printSheet')}
            </Button>
            <Button look="plain" title={t('guide.downloadSheet')} className={styles.download} {...sheetButton(downloadSheet)}>
              <DownloadIcon />
              <span>{t('guide.downloadSheet')}</span>
            </Button>
            <ButtonLink look="outline" href="/studio">
              {t('guide.editDesign')}
            </ButtonLink>
          </div>
        </header>

        <GuideStage ref={stage} design={design} steps={steps} index={index} done={done} count={sewing?.count ?? null} view={view} />

        <main className={styles.side}>
          <h1 className="visually-hidden">{t('meta.guideTitle')}</h1>
          <div ref={scroller} className={styles.scroller}>
            <ol ref={list} className={styles.steps}>
              {steps.map((item, i) => (
                <li key={item.id} className={styles.step} data-current={i === index || undefined} data-done={done[i] || undefined}>
                  <StepThread done={done[i]} />
                  {i === index ? (
                    <h2 ref={heading} tabIndex={-1} className={styles.title} aria-current="step">
                      {item.title}
                      {done[i] && <span className="visually-hidden">, {t('guide.stepDone')}</span>}
                    </h2>
                  ) : (
                    <button type="button" className={styles.jump} onClick={() => goTo(i)}>
                      {item.title}
                      {done[i] && <span className="visually-hidden">, {t('guide.stepDone')}</span>}
                      {item.kind === 'sew' && !done[i] && sewnIn(item, progress) > 0 && <SewnSoFar pattern={item.pattern} count={sewnIn(item, progress)} />}
                    </button>
                  )}
                  {i === index && (
                    <div className={styles.body} data-body>
                      {step.kind === 'sew' ? (
                        <SewControls
                          key={step.id}
                          pattern={step.pattern}
                          onFrame={(position) => stage.current?.moveTo(position)}
                          onCount={onCount}
                          view={view}
                          onView={setView}
                        />
                      ) : step.kind === 'holes' ? (
                        <HoleSheetStep {...holeSheet} body={step.body} onDownload={downloadSheet} />
                      ) : (
                        step.body.map((text) => <p key={text}>{text}</p>)
                      )}
                      {step.kind === 'supplies' && <Supplies design={design} />}
                      {step.kind === 'lines' && (
                        <PageButton label={t('guide.downloadLines')} fileName="chift-line-page.pdf" make={() => linePagePdf(design.card, [t('guide.testLine')])} />
                      )}
                      {step.kind === 'photo' && design.photo && pageFor(design.photo) && (
                        <PageButton label={t('guide.downloadPhoto')} fileName="chift-photo-page.pdf" make={() => photoPagePdf(design.photo!, [t('guide.testLine')])} />
                      )}
                      {step.kind !== 'sew' && done[index] && (
                        <button type="button" className={styles.quiet} onClick={() => setMade(step.id, false)}>
                          {t('guide.notDone')}
                        </button>
                      )}
                      {index === steps.length - 1 && (
                        <>
                          <p className={styles.done}>{t('guide.done')}</p>
                          <Ending design={design} onRestart={restart} />
                        </>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
          <StepBar
            steps={steps}
            index={index}
            parts={parts}
            ready={step.kind === 'sew' ? done[index] : step.kind !== 'holes' || done[index] || made.includes(LINE_MEASURED)}
            onStep={(target) => (target > index ? goOn() : goTo(target, false))}
            ending={
              <Button look="solid" aria-haspopup="dialog" onClick={openShare}>
                {t('guide.shareOnExplore')}
              </Button>
            }
          />
        </main>
        <Notice className={styles.notice} />
      </div>
      <ShareDialog ref={shareDialog} backLabel={t('guide.backToGuide')} />
      {sheet && <PrintSheet sheet={sheet} note={note} />}
    </>
  );
}

/** Shows on a word that waits to be finished how far it is. */
function SewnSoFar({ pattern, count }: { pattern: Pattern; count: number }) {
  const t = useTranslations('guide');
  const chart = useChart(pattern.spec);
  return chart && <small>{t('progressValue', { done: Math.floor(count / 2), total: chart.paths.total / 2 })}</small>;
}
