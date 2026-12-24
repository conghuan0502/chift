'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button, IconButton } from '@/components/Button';
import { Choice, Range, RoomLeft, Swatch } from '@/components/fields';
import { BackIcon, CopyIcon, PlusIcon, PutBackIcon, RemoveIcon, StraightenIcon, TurnIcon } from '@/components/icons';
import { CELL_LIMITS, cardSize, TEAR_LIMIT } from '@/features/design/cards';
import { patternName } from '@/features/design/names';
import { useDesign } from '@/features/design/store';
import type { Pattern } from '@/features/design/types';
import { ALPHABET_IDS, type AlphabetId, alphabetOf, initialHeight } from '@/features/stitch/alphabets';
import { ChartPreview } from '@/features/stitch/ChartPreview';
import { countStitches } from '@/features/stitch/grid';
import { sampleColor, type ThreadCode, THREADS, threadLength } from '@/features/stitch/threads';
import { useChart } from '@/features/stitch/useChart';
import { changeLetters, duplicatePattern, fillCorners, freeCorners, MAX_WORDS } from '../actions';
import { useFeedback } from '../feedback';
import { boundsOf, isInside, resizeFromCenter, tidyAngle } from '../geometry';
import styles from './panels.module.css';

/** The first word, short enough to stay readable in a small preview. */
const sampleOf = (text: string) => text.trim().split(/\s+/)[0]?.slice(0, 7);

export function PatternEditor({ pattern }: { pattern: Pattern }) {
  const t = useTranslations();
  const format = useFormatter();
  const card = useDesign((s) => s.card);
  const sewn = useDesign((s) => s.sewn[pattern.id] ?? 0);
  /** Sewn when the editor was opened. New words start over, and the note about that keeps its place. */
  const [sewnBefore] = useState(sewn);
  const { select, checkpoint, patchPattern } = useDesign.getState();
  const { removePattern, putBack } = useFeedback();
  /** Letters that were chosen and are still being loaded. */
  const [pending, setPending] = useState<AlphabetId | null>(null);
  const [failed, setFailed] = useState(false);
  const chart = useChart(pattern.spec);
  // Counted again when any other piece moves or goes.
  useDesign((s) => s.patterns);
  const corners = chart ? freeCorners(pattern, chart.grid).length : 0;
  /** The stitches as typing left them. Any other change since then, like an undo, starts a new step. */
  const typed = useRef<Pattern[] | null>(null);
  const { spec, thread, cell, x, y, angle = 0 } = pattern;

  const turn = (next: number) => {
    checkpoint();
    patchPattern(pattern.id, { angle: tidyAngle(next) });
  };

  const cols = chart?.grid.cols ?? 1;
  const rows = chart?.grid.rows ?? 1;
  const box = { x, y, width: cols * cell, height: rows * cell };
  const stitches = chart ? countStitches(chart.grid) : 0;
  const alphabet = spec.kind === 'text' ? alphabetOf(spec.alphabet) : null;

  const chooseLetters = async (next: AlphabetId) => {
    setPending(next);
    setFailed(false);
    const arrived = await changeLetters(pattern.id, next).then(
      () => true,
      () => false,
    );
    // Something else may have been chosen while these were loading.
    setPending((current) => (current === next ? null : current));
    if (!arrived) setFailed(true);
  };

  const threads = (
    <Choice<ThreadCode>
      legend={t('editor.thread')}
      note={t('editor.threadNote', { name: t(`names.threads.${thread}`), code: thread })}
      look="swatches"
      value={thread}
      options={THREADS.map(({ code, hex }) => ({ value: code, label: t(`names.threads.${code}`), preview: <Swatch color={hex} /> }))}
      onChange={(code) => {
        checkpoint();
        patchPattern(pattern.id, { thread: code });
      }}
    />
  );

  return (
    <>
      <div className={styles.editorHead}>
        <IconButton look="plain" label={t('editor.back')} onClick={() => select(null)}>
          <BackIcon />
        </IconButton>
        <h2 className={styles.title}>{patternName(pattern, t)}</h2>
        <IconButton look="plain" label={t('editor.copy')} onClick={() => duplicatePattern(pattern.id)}>
          <CopyIcon />
        </IconButton>
        <IconButton look="plain" label={t('editor.remove')} onClick={() => removePattern(pattern)}>
          <RemoveIcon />
        </IconButton>
      </div>

      {spec.kind === 'text' ? (
        <>
          <div>
            <label className={styles.heading} htmlFor="words">
              {t('editor.words')}
            </label>
            <textarea
              id="words"
              className={styles.textarea}
              rows={Math.max(2, spec.text.split('\n').length)}
              maxLength={MAX_WORDS}
              value={spec.text}
              onFocus={() => {
                typed.current = null;
              }}
              onChange={(event) => {
                if (typed.current !== useDesign.getState().patterns) checkpoint();
                patchPattern(pattern.id, { spec: { ...spec, text: event.target.value } });
                typed.current = useDesign.getState().patterns;
              }}
            />
            <RoomLeft text={spec.text} max={MAX_WORDS} />
          </div>
          {sewnBefore > 0 && (
            <p className={styles.note} role="status">
              {sewn > 0 ? t('editor.started', { done: Math.floor(sewn / 2), total: stitches }) : t('editor.restarted')}
            </p>
          )}
          {threads}
          <Choice<AlphabetId>
            legend={t('editor.letters')}
            look="cards"
            pending={pending}
            value={spec.alphabet}
            options={ALPHABET_IDS.map((id) => ({
              value: id,
              label: t(`names.alphabets.${id}.name`),
              preview: (
                <ChartPreview
                  className={styles.sample}
                  spec={{ kind: 'text', text: sampleOf(spec.text) || t('wordMaker.sample'), alphabet: id, height: initialHeight(id) }}
                  color={sampleColor(thread)}
                />
              ),
            }))}
            onChange={(next) => void chooseLetters(next)}
          />
          {failed && (
            <p role="alert" className={styles.error}>
              {t('editor.lettersFailed')}
            </p>
          )}
          {alphabet?.kind === 'drawn' && (
            <Range
              label={t('editor.detail')}
              display={t('editor.detailValue', { count: spec.height })}
              min={alphabet.heights.min}
              max={alphabet.heights.max}
              step={1}
              value={spec.height}
              onStart={checkpoint}
              onChange={(height) => {
                // More stitches of a smaller size, so the words keep their place on the card.
                const nextCell = Math.min(CELL_LIMITS.max, Math.max(CELL_LIMITS.min, (cell * spec.height) / height));
                patchPattern(pattern.id, { spec: { ...spec, height }, cell: nextCell });
              }}
            />
          )}
        </>
      ) : (
        <>
          {chart && corners > 0 && (
            <Button onClick={() => fillCorners(pattern, chart.grid)}>
              <PlusIcon />
              {t('editor.fillCorners', { count: corners })}
            </Button>
          )}
          {threads}
        </>
      )}

      <Range
        label={t('editor.size')}
        display={`${format.number(cell, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mm`}
        min={CELL_LIMITS.min}
        max={CELL_LIMITS.max}
        step={0.1}
        value={cell}
        onStart={checkpoint}
        onChange={(next) => {
          const resized = resizeFromCenter(box, cols * next);
          patchPattern(pattern.id, { x: resized.x, y: resized.y, cell: next });
        }}
        safeFrom={TEAR_LIMIT}
        hint={cell < TEAR_LIMIT ? t('editor.tear') : undefined}
      />

      <div className={styles.rotation}>
        <Range
          label={t('editor.rotation')}
          display={`${format.number(angle)}°`}
          min={-180}
          max={180}
          step={1}
          value={angle}
          onStart={checkpoint}
          onChange={(next) => patchPattern(pattern.id, { angle: next })}
        />
        <IconButton label={t('editor.turn')} onClick={() => turn(angle + 90)}>
          <TurnIcon />
        </IconButton>
        <IconButton label={t('editor.straighten')} disabled={angle === 0} onClick={() => turn(0)}>
          <StraightenIcon />
        </IconButton>
      </div>

      {chart && (
        <p className={styles.facts}>
          {t('editor.facts', {
            stitches,
            width: Math.round(box.width),
            height: Math.round(box.height),
            metres: Math.ceil(threadLength(stitches, cell)),
          })}
        </p>
      )}

      {chart && !isInside(boundsOf(box, angle), cardSize(card)) && (
        // Below the sliders, so they stay put while one of them is dragged.
        <div className={styles.problem} role="status">
          <p>{t('editor.offCard')}</p>
          <Button onClick={() => void putBack(pattern)}>
            <PutBackIcon />
            {t('editor.putBack')}
          </Button>
        </div>
      )}
    </>
  );
}
