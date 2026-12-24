'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { IconButton } from '@/components/Button';
import { RoomLeft } from '@/components/fields';
import { PencilIcon, PlusIcon } from '@/components/icons';
import { patternName } from '@/features/design/names';
import { useDesign } from '@/features/design/store';
import type { Pattern } from '@/features/design/types';
import { countStitches } from '@/features/stitch/grid';
import type { MotifGroup } from '@/features/stitch/motifs';
import { threadOf } from '@/features/stitch/threads';
import { useChart } from '@/features/stitch/useChart';
import { addWords, MAX_WORDS } from '../actions';
import type { Problem } from '../checks';
import { PatternEditor } from './PatternEditor';
import { ShapePicker } from './ShapePicker';
import styles from './panels.module.css';

/** A piece on the card. Next to its name is what needs a look or how far it is. */
function PieceRow({ pattern, problem }: { pattern: Pattern; problem?: 'offCard' | 'tight' | 'noWords' }) {
  const t = useTranslations();
  const chart = useChart(pattern.spec);
  const sewn = useDesign((s) => s.sewn[pattern.id] ?? 0);
  const note = problem
    ? t(`stitchPanel.${problem === 'noWords' ? 'empty' : problem}`)
    : sewn > 0 && chart
      ? t('stitchPanel.sewn', { done: Math.floor(sewn / 2), total: countStitches(chart.grid) })
      : null;
  return (
    <button type="button" className={styles.listItem} onClick={() => useDesign.getState().select(pattern.id)}>
      <span className={styles.dot} style={{ background: threadOf(pattern.thread).hex }} />
      <span className={styles.listName}>{patternName(pattern, t)}</span>
      <span className={styles.listAction} data-problem={problem ? '' : undefined}>
        {note ?? <span className="visually-hidden">{t('stitchPanel.edit')}</span>}
      </span>
      <PencilIcon />
    </button>
  );
}

export function StitchPanel({ problems }: { problems: Problem[] }) {
  const t = useTranslations();
  const patterns = useDesign((s) => s.patterns);
  const selected = useDesign((s) => s.patterns.find((p) => p.id === s.selection));
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<'idle' | 'adding' | 'failed'>('idle');
  const [group, setGroup] = useState<MotifGroup>('stars');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || status === 'adding') return;
    const last = patterns.findLast((p) => p.spec.kind === 'text');
    setStatus('adding');
    const isAdded = await addWords(draft.trim(), last?.spec.kind === 'text' ? last.spec.alphabet : 'loveLetter').catch(() => false);
    setStatus(isAdded ? 'idle' : 'failed');
    if (isAdded) setDraft('');
  };

  if (selected) return <PatternEditor key={selected.id} pattern={selected} />;

  return (
    <>
      <form onSubmit={submit}>
        <label className={styles.heading} htmlFor="new-words">
          {t('stitchPanel.newWords')}
        </label>
        <div className={styles.addRow}>
          <input
            id="new-words"
            className={styles.input}
            value={draft}
            maxLength={MAX_WORDS}
            placeholder={t('stitchPanel.placeholder')}
            autoComplete="off"
            aria-describedby={status === 'failed' ? 'new-words-problem' : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              if (status === 'failed') setStatus('idle');
            }}
          />
          <IconButton look="solid" type="submit" label={t('stitchPanel.addWords')} busy={status === 'adding'} disabled={!draft.trim()}>
            <PlusIcon />
          </IconButton>
        </div>
        <RoomLeft text={draft} max={MAX_WORDS} />
        {status === 'failed' && (
          <p id="new-words-problem" role="alert" className={styles.error}>
            {t('stitchPanel.addFailed')}
          </p>
        )}
      </form>
      {patterns.length > 0 && (
        <section>
          <h2 className={styles.heading}>{t('stitchPanel.onCard')}</h2>
          <ul className={styles.list}>
            {patterns.map((pattern) => (
              <li key={pattern.id}>
                <PieceRow pattern={pattern} problem={problems.flatMap((p) => (p.kind !== 'sample' && p.pattern.id === pattern.id ? p.kind : []))[0]} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ShapePicker group={group} onGroup={setGroup} />
    </>
  );
}
