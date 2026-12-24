'use client';

import { useTranslations } from 'next-intl';
import { useDeferredValue, useState } from 'react';
import { ButtonLink } from '@/components/Button';
import { Choice } from '@/components/fields';
import { FIRST_ALPHABET_IDS, type AlphabetId, initialHeight } from '@/features/stitch/alphabets';
import { ChartPreview } from '@/features/stitch/ChartPreview';
import { countStitches } from '@/features/stitch/grid';
import { StitchArt } from '@/features/stitch/StitchArt';
import type { ChartSpec } from '@/features/stitch/types';
import { useChart } from '@/features/stitch/useChart';
import '@/lib/gsapPlugins/scrollTrigger';
import styles from './WordMaker.module.css';

const MAX_LENGTH = 24;

export function WordMaker() {
  const t = useTranslations();
  const [text, setText] = useState(() => t('wordMaker.default'));
  const [alphabet, setAlphabet] = useState<AlphabetId>('loveLetter');
  const words = useDeferredValue(text);
  const spec: ChartSpec = { kind: 'text', text: words, alphabet, height: initialHeight(alphabet) };
  const chart = useChart(spec);
  const sample = words.trim().split(/\s+/).at(-1)?.slice(0, 7) || t('wordMaker.sample');

  return (
    <section id="letters" className={styles.section} aria-labelledby="letters-title">
      <div className={styles.top}>
        <h2 data-rise id="letters-title">{t('wordMaker.title')}</h2>
        <label data-rise className={styles.field}>
          <span>{t('wordMaker.label')}</span>
          <input
            value={text}
            maxLength={MAX_LENGTH}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
      </div>

      <div className={styles.preview}>
        {chart ? (
          <svg viewBox={`0 0 ${chart.grid.cols} ${chart.grid.rows}`} role="img" aria-label={t('wordMaker.preview', { words })}>
            <StitchArt chart={chart} color="#fbf8f1" reveal="scroll" />
          </svg>
        ) : (
          <p>{text.trim() ? '' : t('wordMaker.empty')}</p>
        )}
      </div>

      <div className={styles.bottom}>
        <div data-rise className={styles.letters}>
          <Choice<AlphabetId>
            legend={t('wordMaker.letters')}
            note={t(`names.alphabets.${alphabet}.note`)}
            look="cards"
            value={alphabet}
            options={FIRST_ALPHABET_IDS.map((id) => ({
              value: id,
              label: t(`names.alphabets.${id}.name`),
              preview: (
                <ChartPreview
                  className={styles.sample}
                  spec={{ kind: 'text', text: sample, alphabet: id, height: initialHeight(id) }}
                  color="#cb2030"
                />
              ),
            }))}
            onChange={setAlphabet}
          />
        </div>
        <div data-rise className={styles.action}>
          <p aria-live="polite">{chart ? t('wordMaker.stitches', { count: countStitches(chart.grid) }) : ''}</p>
          <ButtonLink look="light" size="large" href={{ pathname: '/studio', query: { words: text.trim(), alphabet } }}>
            {t('wordMaker.cta')}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
