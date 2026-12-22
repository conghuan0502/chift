'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/Button';
import { Choice, Range, Swatch } from '@/components/fields';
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
import { boundsOf, isInside, resizeFromCenter, tidyAngle } from '../geometry';
import styles from './panels.module.css';

/** The first word, short enough to stay readable in a small preview. */
const sampleOf = (text: string) => text.trim().split(/\s+/)[0]?.slice(0, 7);

export function PatternEditor({ pattern }: { pattern: Pattern }) {
  const t = useTranslations();
  const format = useFormatter();
  const card = useDesign((s) => s.card);
  const { select, checkpoint, patchPattern, removePattern } = useDesign.getState();
  const chart = useChart(pattern.spec);
  // Counted again when any other piece moves or goes.
  useDesign((s) => s.patterns);
  const corners = chart ? freeCorners(pattern, chart.grid).length : 0;
  const typing = useRef(false);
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
      <Button look="plain" className={styles.back} onClick={() => select(null)}>
        {t('editor.back')}
      </Button>

      {spec.kind === 'text' ? (
        <>
          <div>
            <label className={styles.heading} htmlFor="words">
              {t('editor.words')}
            </label>
            <textarea
              id="words"
              className={styles.textarea}
              rows={2}
              maxLength={MAX_WORDS}
              value={spec.text}
              onFocus={() => {
                typing.current = false;
              }}
              onChange={(event) => {
                if (!typing.current) checkpoint();
                typing.current = true;
                patchPattern(pattern.id, { spec: { ...spec, text: event.target.value } });
              }}
            />
          </div>
          {threads}
          <Choice<AlphabetId>
            legend={t('editor.letters')}
            look="cards"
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
            onChange={(next) => void changeLetters(pattern.id, next)}
          />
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
          <h2 className={styles.title}>{patternName(pattern, t)}</h2>
          {chart && corners > 0 && (
            <Button onClick={() => fillCorners(pattern, chart.grid)}>{t('editor.fillCorners', { count: corners })}</Button>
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
        hint={cell < TEAR_LIMIT ? t('editor.tear') : undefined}
      />

      <div className={styles.group}>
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
        <div className={styles.row}>
          <Button onClick={() => turn(angle + 90)}>{t('editor.turn')}</Button>
          <Button look="plain" disabled={angle === 0} onClick={() => turn(0)}>
            {t('editor.straighten')}
          </Button>
        </div>
      </div>

      {chart && (
        <p className={styles.facts}>
          {t('editor.facts', {
            stitches,
            width: Math.round(box.width),
            height: Math.round(box.height),
            metres: Math.ceil(threadLength(stitches, cell)),
          })}
          {!isInside(boundsOf(box, angle), cardSize(card)) && <strong> {t('editor.offCard')}</strong>}
        </p>
      )}

      <div className={styles.row}>
        <Button onClick={() => duplicatePattern(pattern.id)}>{t('editor.copy')}</Button>
        <Button look="plain" onClick={() => removePattern(pattern.id)}>
          {t('editor.remove')}
        </Button>
      </div>
    </>
  );
}
