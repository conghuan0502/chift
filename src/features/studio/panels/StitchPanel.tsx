'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/Button';
import { patternName } from '@/features/design/names';
import { useDesign } from '@/features/design/store';
import type { MotifGroup } from '@/features/stitch/motifs';
import { threadOf } from '@/features/stitch/threads';
import { addWords, MAX_WORDS } from '../actions';
import { PatternEditor } from './PatternEditor';
import { ShapePicker } from './ShapePicker';
import styles from './panels.module.css';

export function StitchPanel() {
  const t = useTranslations();
  const patterns = useDesign((s) => s.patterns);
  const selected = useDesign((s) => s.patterns.find((p) => p.id === s.selection));
  const select = useDesign((s) => s.select);
  const [draft, setDraft] = useState('');
  const [group, setGroup] = useState<MotifGroup>('stars');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    const last = patterns.findLast((p) => p.spec.kind === 'text');
    void addWords(draft.trim(), last?.spec.kind === 'text' ? last.spec.alphabet : 'loveLetter');
    setDraft('');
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
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button look="solid" type="submit" disabled={!draft.trim()}>
            {t('stitchPanel.addWords')}
          </Button>
        </div>
      </form>
      {patterns.length > 0 && (
        <section>
          <h2 className={styles.heading}>{t('stitchPanel.onCard')}</h2>
          <ul className={styles.list}>
            {patterns.map((pattern) => (
              <li key={pattern.id}>
                <button type="button" className={styles.listItem} onClick={() => select(pattern.id)}>
                  <span className={styles.dot} style={{ background: threadOf(pattern.thread).hex }} />
                  <span className={styles.listName}>{patternName(pattern, t)}</span>
                  <span className={styles.listAction}>{t('stitchPanel.edit')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ShapePicker group={group} onGroup={setGroup} />
    </>
  );
}
