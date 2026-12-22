'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/Button';
import { DownloadIcon } from '@/components/icons';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Wordmark } from '@/components/Wordmark';
import { useDesign, useDesignValue } from '@/features/design/store';
import { useSavedDesign } from '@/features/design/useSavedDesign';
import { cardSize } from '@/features/design/cards';
import { ShareDialog } from '@/features/explore/ShareDialog';
import { downloadFile } from '@/features/studio/exportPicture';
import { Ending } from './Ending';
import { GuideStage, type StageView } from './GuideStage';
import styles from './Guide.module.css';
import { drawNote, holeSheetPdf } from './holeSheetPdf';
import { linePagePdf } from './linePage';
import { PageButton } from './PageButton';
import { pageFor, photoPagePdf } from './photoPage';
import { PrintSheet } from './PrintSheet';
import { SewControls } from './SewControls';
import type { SewStageHandle } from './SewStage';
import { StepBar } from './StepBar';
import { planSteps } from './steps';
import { Supplies } from './Supplies';
import { useHoleSheet } from './useHoleSheet';

/** Opens where the last session stopped. */
function firstStep(steps: ReturnType<typeof planSteps>, sewn: Record<string, number>) {
  const inProgress = steps.findLastIndex((step) => step.kind === 'sew' && (sewn[step.id] ?? 0) > 0);
  return Math.max(0, inProgress);
}

export function Guide() {
  return useSavedDesign() ? <GuideContent /> : <div className={styles.guide} />;
}

function GuideContent() {
  const t = useTranslations();
  const design = useDesignValue();
  const steps = useMemo(() => planSteps(design, t), [design, t]);
  const [index, setIndex] = useState(() => firstStep(steps, useDesign.getState().sewn));
  const [count, setCount] = useState<number | null>(null);
  const [stitched, setStitched] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const before = useRef<number[] | null>(null);
  const [view, setView] = useState<StageView>('close');
  const stage = useRef<SewStageHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const step = steps[Math.min(index, steps.length - 1)];

  const shareDialog = useRef<HTMLDialogElement>(null);
  const openShare = () => {
    const box = shareDialog.current;
    if (!box || box.open) return;
    box.showModal();
    if (canAnimate()) gsap.from(box, { y: 24, autoAlpha: 0, duration: 0.4, clearProps: 'all' });
  };

  const sheet = useHoleSheet(design);
  const hasHoles = sheet !== null && sheet.holes.length > 0;
  const size = cardSize(design.card);
  const note = [t('guide.testLine'), t('guide.sheetSize', size)];

  const downloadSheet = () => {
    if (!sheet) return;
    const url = URL.createObjectURL(new Blob([holeSheetPdf(sheet, drawNote(note))], { type: 'application/pdf' }));
    downloadFile(url, `chift-hole-sheet-${size.width}x${size.height}mm.pdf`);
    setTimeout(URL.revokeObjectURL, 10_000, url);
  };

  const onCount = useCallback((sewn: number, total: number) => {
    setCount(sewn);
    setStitched(sewn >= total);
  }, []);

  const goTo = (target: number, focusTitle = true) => {
    before.current = [...(list.current?.children ?? [])].map((item) => item.getBoundingClientRect().top);
    setCount(null);
    setStitched(false);
    setIndex(target);
    // The step bar keeps its focus, unless the button that was pressed is about to go.
    if (focusTitle || target === 0 || target === steps.length - 1) {
      requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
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
          <Wordmark />
          <div className={styles.actions}>
            <LanguageSwitcher />
            <Button look="plain" className={styles.print} onClick={() => window.print()} disabled={!hasHoles}>
              {t('guide.printSheet')}
            </Button>
            <Button look="plain" title={t('guide.downloadSheet')} className={styles.download} onClick={downloadSheet} disabled={!hasHoles}>
              <DownloadIcon />
              <span>{t('guide.downloadSheet')}</span>
            </Button>
            <ButtonLink look="outline" href="/studio">
              {t('guide.editDesign')}
            </ButtonLink>
          </div>
        </header>

        <GuideStage ref={stage} design={design} steps={steps} index={index} count={count} view={view} />

        <main className={styles.side}>
          <h1 className="visually-hidden">{t('meta.guideTitle')}</h1>
          <div ref={scroller} className={styles.scroller}>
            <ol ref={list} className={styles.steps}>
              {steps.map((item, i) => (
                <li key={item.id} className={styles.step} data-state={i === index ? 'current' : i < index ? 'past' : 'next'}>
                  {i === index ? (
                    <h2 ref={heading} tabIndex={-1} className={styles.title} aria-current="step">
                      {item.title}
                    </h2>
                  ) : (
                    <button type="button" className={styles.jump} onClick={() => goTo(i)}>
                      {item.title}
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
                      {step.kind === 'holes' && (
                        <div className={styles.sheetActions}>
                          <Button onClick={() => window.print()} disabled={!hasHoles}>
                            {t('guide.printSheet')}
                          </Button>
                          <Button onClick={downloadSheet} disabled={!hasHoles}>
                            {t('guide.downloadSheet')}
                          </Button>
                        </div>
                      )}
                      {step.kind === 'holes' && sheet && !hasHoles && <p>{t('guide.nothing')}</p>}
                      {index === steps.length - 1 && (
                        <>
                          <p className={styles.done}>{t('guide.done')}</p>
                          <Ending design={design} />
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
            ready={step.kind !== 'sew' || stitched}
            onStep={(target) => goTo(target, false)}
            ending={
              <Button look="solid" aria-haspopup="dialog" onClick={openShare}>
                {t('guide.shareOnExplore')}
              </Button>
            }
          />
        </main>
      </div>
      <ShareDialog ref={shareDialog} backLabel={t('guide.backToGuide')} />
      {sheet && <PrintSheet sheet={sheet} note={note} />}
    </>
  );
}
