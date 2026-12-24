'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Button, IconButton } from '@/components/Button';
import { Choice, Range } from '@/components/fields';
import { AllDoneIcon, BackIcon, CloseUpIcon, ForwardIcon, PauseIcon, PlayIcon, RetryIcon, RowBackIcon, RowNextIcon, WholeIcon } from '@/components/icons';
import { say } from '@/components/Notice';
import type { Translator } from '@/i18n/translator';
import { patternName } from '@/features/design/names';
import type { Pattern } from '@/features/design/types';
import { threadOf } from '@/features/stitch/threads';
import { type Chart, useChartState } from '@/features/stitch/useChart';
import { SewingHint } from '@/features/tour/SewingHint';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import styles from './Guide.module.css';
import type { StageView } from './GuideStage';
import { currentRun, type Speed, usePlayer } from './usePlayer';

interface SewControlsProps {
  pattern: Pattern;
  onFrame: (position: number) => void;
  onCount: (count: number, total: number) => void;
  view: StageView;
  onView: (view: StageView) => void;
}

function instruction(chart: Chart, index: number, turned: boolean, t: Translator) {
  const { runs } = chart.sequence;
  const { row, col, length } = runs[index];
  const before = runs[index - 1];
  const jump = before ? Math.hypot(before.row - row, before.col - col) : 0;
  const move = !before ? `${turned ? `${t('guide.turnCard')} ` : ''}${t('guide.start')} ` : jump > 6 ? `${t('guide.moveAcross')} ` : '';
  const how = length === 1 ? t('guide.single') : t('guide.run', { count: length });
  return move + how;
}

export function SewControls(props: SewControlsProps) {
  const t = useTranslations('guide');
  const { chart, status, retry } = useChartState(props.pattern.spec);
  if (chart) return <Controls {...props} chart={chart} />;
  if (status === 'failed') {
    return (
      <div className={styles.failed} role="alert">
        <p>{t('patternFailed')}</p>
        <Button onClick={retry}>
          <RetryIcon />
          {t('tryAgain')}
        </Button>
      </div>
    );
  }
  if (status === 'loading') {
    return (
      <p role="status" className={`${styles.waiting} sewing`}>
        {t('patternLoading')}
      </p>
    );
  }
  return <p>{t('nothing')}</p>;
}

function Controls({ pattern, chart, onFrame, onCount, view, onView }: SewControlsProps & { chart: Chart }) {
  const t = useTranslations();
  const player = usePlayer(pattern.id, chart, onFrame);
  const { count, total, playing, speed, setSpeed, toggle, goToRun, goTo, step } = player;
  const { runs } = chart.sequence;
  const finished = count >= total;
  const index = currentRun(chart, count);
  const thread = threadOf(pattern.thread);
  // A row is sewn as diagonals to the right, then as the ones that cross them.
  const { start, length } = runs[index];
  const crossing = count - start >= length;

  useEffect(() => onCount(count, total), [count, total, onCount]);

  // A hop shows that the text is about another row now. While it plays, the needle shows that already.
  const row = useRef<HTMLParagraphElement>(null);
  const shown = useRef({ index, finished });
  useGSAP(
    () => {
      const before = shown.current;
      shown.current = { index, finished };
      if ((before.index === index && before.finished === finished) || (playing && !finished) || !canAnimate()) return;
      const isAhead = finished || index > before.index;
      gsap.from(row.current, { y: isAhead ? 7 : -7, autoAlpha: 0, duration: 0.35, ease: 'back.out(2.5)', clearProps: 'all' });
    },
    { dependencies: [index, finished], revertOnUpdate: true },
  );

  // Most of the sewing happens away from the screen, so nobody has to click through every row.
  const markAll = () => {
    goTo(total);
    say({
      text: t('guide.marked', { name: patternName(pattern, t) }),
      action: { label: t('common.undo'), onAct: () => goTo(count) },
    });
  };

  return (
    <>
      <p className={styles.thread}>
        <span className={styles.spool} style={{ background: thread.hex }} />
        {t('guide.thread', { name: t(`names.threads.${thread.code}`), code: thread.code })}
      </p>
      <div className={styles.instruction} aria-live={playing ? 'off' : 'polite'}>
        <p ref={row} className={styles.run}>
          {finished ? t('guide.allStitched') : t('guide.row', { row: runs[index].row + 1, count: runs[index].length })}
        </p>
        <p>{finished ? t('guide.leaveTail') : instruction(chart, index, Boolean(pattern.angle), t)}</p>
      </div>

      <SewingHint playing={playing} />
      {/* Like the buttons of a player: a row further out, a stitch closer in. */}
      <div>
        <div className={styles.player}>
          <IconButton label={t('guide.previousRow')} onClick={() => goToRun(finished ? runs.length - 1 : index - 1)} disabled={count === 0}>
            <RowBackIcon />
          </IconButton>
          <IconButton label={t('guide.previousStitch')} onClick={() => step(-1)} disabled={count === 0}>
            <BackIcon />
          </IconButton>
          <Button look={finished ? 'outline' : 'solid'} onClick={toggle}>
            {playing ? <PauseIcon /> : finished ? <RetryIcon /> : <PlayIcon />}
            {playing ? t('guide.pause') : finished ? t('guide.replay') : t('guide.play')}
          </Button>
          <IconButton label={t('guide.nextStitch')} onClick={() => step(1)} disabled={finished}>
            <ForwardIcon />
          </IconButton>
          <IconButton label={t('guide.nextRow')} onClick={() => goToRun(index + 1)} disabled={finished}>
            <RowNextIcon />
          </IconButton>
        </div>
        <p className={styles.stitch}>
          {!finished &&
            t(crossing ? 'guide.crossing' : 'guide.diagonal', { step: count - start - (crossing ? length : 0) + 1, total: length })}
        </p>
      </div>

      <div>
        <Range
          label={t('guide.progress')}
          display={t('guide.progressValue', { done: Math.floor(count / 2), total: total / 2 })}
          min={0}
          max={runs.length}
          step={1}
          value={finished ? runs.length : index}
          onChange={goToRun}
        />
        {/* It keeps its place when everything is stitched, so nothing below it jumps. */}
        <Button look="plain" className={styles.quiet} onClick={markAll} disabled={finished}>
          <AllDoneIcon />
          {t('guide.markStitched')}
        </Button>
      </div>

      <div className={styles.options}>
        <Choice<StageView>
          legend={t('guide.view')}
          look="icons"
          value={view}
          options={[
            { value: 'close', label: t('guide.close'), preview: <CloseUpIcon /> },
            { value: 'card', label: t('guide.whole'), preview: <WholeIcon /> },
          ]}
          onChange={onView}
        />
        <Choice<Speed>
          legend={t('guide.speed')}
          value={speed}
          options={[
            { value: 'slow', label: t('guide.slow') },
            { value: 'normal', label: t('guide.normal') },
            { value: 'fast', label: t('guide.fast') },
          ]}
          onChange={setSpeed}
        />
      </div>
      <p className={styles.hint}>{t('guide.zoomHint')}</p>
    </>
  );
}
