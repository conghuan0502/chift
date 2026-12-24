'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, type MouseEvent, useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import { ButtonLink, IconButton } from '@/components/Button';
import { CardIcon, DownloadIcon, PhotoIcon, RedoIcon, StitchIcon, ToolsIcon, UndoIcon } from '@/components/icons';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Notice, say } from '@/components/Notice';
import { Opening } from '@/components/Opening';
import { useMatches } from '@/components/useMatches';
import { Wordmark } from '@/components/Wordmark';
import { canAnimate, gsap, useGSAP } from '@/lib/gsap';
import { findIdea, type IdeaId } from '@/features/design/ideas';
import { SaveStatus } from '@/features/design/SaveStatus';
import { canRedo, canUndo, useDesign } from '@/features/design/store';
import type { Design } from '@/features/design/types';
import { isInProgress, isPierced, isUntouched } from '@/features/design/untouched';
import { useSavedDesign } from '@/features/design/useSavedDesign';
import { meetTour, restartSteps } from '@/features/tour/store';
import { Tour } from '@/features/tour/Tour';
import { UndoHint } from '@/features/tour/UndoHint';
import { useTour } from '@/features/tour/useTour';
import { useRouter } from '@/i18n/navigation';
import { ALPHABET_IDS } from '@/features/stitch/alphabets';
import { addFirstWords, addPhotoFile, MAX_WORDS } from './actions';
import { Canvas } from './Canvas';
import { CheckDialog } from './CheckDialog';
import { findProblems, type Problem } from './checks';
import { CropDialog } from './crop/CropDialog';
import { useFeedback, useFreshOffers, useProblems } from './feedback';
import { ReplaceDialog } from './ReplaceDialog';
import { type TabId, TabNote } from './TabNote';
import { SaveDialog } from './SaveDialog';
import { useFileDrop } from './useFileDrop';
import { useToolsFold } from './useToolsFold';
import { PhotoError, type PhotoErrorCode } from './upload';
import { CardPanel } from './panels/CardPanel';
import { PhotoPanel } from './panels/PhotoPanel';
import { StitchPanel } from './panels/StitchPanel';
import styles from './Studio.module.css';

const TABS: TabId[] = ['card', 'photo', 'stitches'];
const TAB_ICONS = { card: CardIcon, photo: PhotoIcon, stitches: StitchIcon };

/** Which way an arrow key goes. The tabs are above each other or, on a phone, side by side. */
const ARROWS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** What a link from the landing page can ask for. */
export interface StudioStart {
  idea?: string;
  words?: string;
  alphabet?: string;
}

export function Studio({ start }: { start: StudioStart }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const ready = useSavedDesign();
  const started = useRef(false);
  const svg = useRef<SVGSVGElement>(null);
  const [tab, setTab] = useState<TabId>('card');
  const [saving, setSaving] = useState(false);
  /** What is wrong right now, and what was wrong when someone wanted to start. */
  const checked = useProblems();
  const { problems } = checked;
  const tour = useTour(ready, checked);
  const [stops, setStops] = useState<Problem[]>([]);
  const [checking, setChecking] = useState(false);
  const [leaving, startLeaving] = useTransition();
  /** A ready-made card that waits for a yes before it replaces someone's own. */
  const [replacement, setReplacement] = useState<{ id: IdeaId; design: Design } | null>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const redoButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<PhotoErrorCode | null>(null);

  const [opening, setOpening] = useState(false);
  const [cropping, setCropping] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const { open, fold } = useToolsFold(svg, tools);
  const isNarrow = useMatches('(max-width: 860px)');
  /** For when something in a tab is needed, so it has to be there to be seen. */
  const showTab = (id: TabId) => {
    fold(true);
    setTab(id);
  };

  const photo = useDesign((s) => s.photo);
  const undoable = useDesign(canUndo);
  const redoable = useDesign(canRedo);
  const inProgress = useDesign(isInProgress);
  const pierced = useDesign(isPierced);
  const isEmpty = useDesign((s) => s.patterns.length === 0);
  const saved = useDesign((s) => s.saved);
  const { step: changeBack, sayUndoable } = useFeedback();
  useFreshOffers();

  // Before the first card is shown, and before a link puts something else on it.
  useLayoutEffect(() => {
    if (ready) meetTour();
  }, [ready]);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const idea = start.idea && findIdea(start.idea, locale);
    const mustAsk = idea && !isUntouched(useDesign.getState());
    if (mustAsk) setReplacement(idea);
    else if (idea) {
      useDesign.getState().open(idea.design);
      restartSteps();
    }
    if (start.words && !mustAsk) {
      const alphabet = ALPHABET_IDS.find((id) => id === start.alphabet) ?? 'loveLetter';
      void addFirstWords(start.words.slice(0, MAX_WORDS), alphabet);
    }
    // The address is cleaned so a reload keeps later edits.
    if (idea || start.words) router.replace('/studio', { scroll: false });
  }, [ready, start, router, locale]);

  useEffect(
    () =>
      useDesign.subscribe((state, before) => {
        if (!state.selection || state.selection === before.selection) return;
        setTab(state.selection === 'photo' ? 'photo' : 'stitches');
      }),
    [],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const inField = event.target instanceof HTMLElement && event.target.matches('textarea, input:not([type="radio"], [type="range"])');
      // A dialog on top works on a draft of its own.
      if (document.querySelector('dialog[open]')) return;
      if (inField || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      const direction = key === 'y' || (key === 'z' && event.shiftKey) ? 'redo' : key === 'z' ? 'undo' : null;
      if (!direction) return;
      event.preventDefault();
      latestStep.current(direction);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // A card the browser could not store is lost when the page closes, so it asks first.
  useEffect(() => {
    if (saved) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!isUntouched(useDesign.getState())) event.preventDefault();
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [saved]);

  const onFile = async (file: File) => {
    setError(null);
    setOpening(true);
    try {
      await addPhotoFile(file);
      sayUndoable(t('studio.photoAdded'));
    } catch (reason) {
      showTab('photo');
      setError(reason instanceof PhotoError ? reason.code : 'unknown');
    } finally {
      setOpening(false);
    }
  };

  // The way through a first card is told in the tools.
  const isTouring = tour !== null;
  useEffect(() => {
    if (isTouring) fold(true);
    // Only when it starts. After that, people decide.
  }, [isTouring]);

  const dropping = useFileDrop((file) => ready && !opening && void onFile(file));
  const pick = () => picker.current?.click();

  // The tools of another tab slide in from the side that tab is on.
  const shownTab = useRef(tab);
  useGSAP(
    () => {
      const step = Math.sign(TABS.indexOf(tab) - TABS.indexOf(shownTab.current));
      shownTab.current = tab;
      if (!step || !panel.current || !canAnimate()) return;
      gsap.from(panel.current.children, { x: step * 18, autoAlpha: 0, duration: 0.35, stagger: 0.03, clearProps: 'all' });
    },
    { dependencies: [tab] },
  );

  const step = (direction: 'undo' | 'redo') => {
    if (!changeBack(direction)) return;
    const icon = (direction === 'undo' ? undoButton : redoButton).current?.querySelector(':scope > svg:last-of-type');
    if (!icon || !canAnimate()) return;
    const turn = direction === 'undo' ? -50 : 50;
    gsap.fromTo(icon, { rotation: turn }, { rotation: 0, duration: 0.5, ease: 'back.out(2)', overwrite: true, clearProps: 'all' });
  };
  // The keyboard listener is added once and calls the latest version.
  const latestStep = useRef(step);
  useEffect(() => {
    latestStep.current = step;
  });

  const askForWords = () => {
    useDesign.getState().select(null);
    showTab('stitches');
    requestAnimationFrame(() => document.getElementById('new-words')?.focus());
  };

  const onStart = async (event: MouseEvent) => {
    // A new tab or window is the reader's own choice. Work in progress was checked when it was started.
    if (event.ctrlKey || event.metaKey || event.shiftKey || (inProgress && !isEmpty)) return;
    event.preventDefault();
    if (isEmpty) {
      askForWords();
      say({ text: t('studio.needStitches') });
      return;
    }
    setChecking(true);
    const found = await findProblems(useDesign.getState()).catch(() => []);
    setChecking(false);
    if (found.length) setStops(found);
    else startLeaving(() => router.push('/studio/guide'));
  };

  const askForPhoto = () => {
    showTab('photo');
    pick();
  };

  const onFix = (problem: Problem) => {
    if (problem.kind === 'sample') {
      askForPhoto();
      return;
    }
    showTab('stitches');
    useDesign.getState().select(problem.pattern.id);
  };

  const replaceWith = (id: IdeaId, design: Design) => {
    useDesign.getState().load(design);
    restartSteps();
    sayUndoable(t('studio.ideaOpened', { title: t(`ideas.items.${id}.title`) }));
  };

  const onIdea = (id: IdeaId, design: Design) => {
    if (isUntouched(useDesign.getState())) replaceWith(id, design);
    else setReplacement({ id, design });
  };

  const changeTab = (id: TabId) => {
    showTab(id);
    const { selection, select } = useDesign.getState();
    if (selection && (id === 'card' || (selection === 'photo') !== (id === 'photo'))) select(null);
  };

  return (
    <div className={styles.studio} data-tour={tour?.about}>
      <h1 className="visually-hidden">{t('meta.studioTitle')}</h1>
      <header className={styles.header}>
        <div className={styles.home}>
          <Wordmark />
          {ready && <SaveStatus className={styles.saved} />}
        </div>
        <div className={styles.actions}>
          <LanguageSwitcher />
          <div className={styles.undo}>
            <IconButton ref={undoButton} look="plain" label={t('common.undo')} keys="Ctrl+Z" onClick={() => step('undo')} disabled={!undoable}>
              <UndoIcon />
            </IconButton>
            <UndoHint />
          </div>
          <IconButton ref={redoButton} look="plain" label={t('common.redo')} keys="Ctrl+Y" onClick={() => step('redo')} disabled={!redoable}>
            <RedoIcon />
          </IconButton>
          <IconButton look="plain" label={t('studio.save')} aria-haspopup="dialog" onClick={() => setSaving(true)} disabled={!ready}>
            <DownloadIcon />
          </IconButton>
          {/* It leads once the card is ready for it. */}
          <ButtonLink href="/studio/guide" look={tour && tour.step !== 'start' ? 'outline' : 'solid'} onClick={onStart} busy={checking || leaving}>
            {t(ready && inProgress ? 'studio.continue' : 'studio.start')}
          </ButtonLink>
        </div>
      </header>

      {ready ? (
        <Canvas
          svgRef={svg}
          dropping={dropping}
          opening={opening}
          offerPhoto={tab === 'photo'}
          pointed={tour?.pieces}
          onPick={pick}
          onCrop={() => setCropping(true)}
        />
      ) : (
        <Opening className={styles.loading} label={t('studio.loading')} />
      )}

      <aside className={styles.side} aria-label={t('studio.tools')} data-folded={!open || undefined}>
        <div className={styles.rail}>
          <div
            role="tablist"
            aria-label={t('studio.tools')}
            aria-orientation={isNarrow ? 'horizontal' : 'vertical'}
            className={styles.tabs}
            style={{ '--tab': TABS.indexOf(tab) } as CSSProperties}
          >
            {TABS.map((id, index) => {
              const Icon = TAB_ICONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls="tool-panel"
                  tabIndex={tab === id ? 0 : -1}
                  className={styles.tab}
                  onClick={() => changeTab(id)}
                  onKeyDown={(event) => {
                    const step = ARROWS[event.key];
                    if (!step) return;
                    event.preventDefault();
                    const next = TABS[(index + step + TABS.length) % TABS.length];
                    changeTab(next);
                    document.getElementById(`tab-${next}`)?.focus();
                  }}
                >
                  <Icon />
                  <span className={styles.tabName}>{t(`studio.tabs.${id}`)}</span>
                  {ready && <TabNote tab={id} problems={problems} />}
                </button>
              );
            })}
          </div>
          <IconButton
            look="plain"
            className={styles.fold}
            label={t(open ? 'studio.hideTools' : 'studio.showTools')}
            tipSide="right"
            aria-expanded={open}
            aria-controls="tools"
            onClick={() => fold(!open)}
          >
            <ToolsIcon />
          </IconButton>
        </div>
        <div ref={tools} id="tools" className={styles.tools}>
          {tour && (
            <Tour tour={tour} onPhoto={askForPhoto} opening={opening} onAddWords={askForWords} onStart={onStart} starting={checking || leaving} />
          )}
          <div ref={panel} role="tabpanel" id="tool-panel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
            {!saved && <p className={styles.warning}>{t('studio.notSaved')}</p>}
            {ready && pierced && tab !== 'photo' && <p className={styles.warning}>{t('studio.pierced')}</p>}
            {ready && tab === 'card' && <CardPanel onIdea={onIdea} />}
            {ready && tab === 'photo' && (
              <PhotoPanel
                onPick={pick}
                onCrop={() => setCropping(true)}
                dropping={dropping}
                opening={opening}
                error={error && t(`photoErrors.${error}`)}
              />
            )}
            {ready && tab === 'stitches' && <StitchPanel problems={problems} />}
          </div>
        </div>
      </aside>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          if (file) void onFile(file);
          event.target.value = '';
        }}
      />
      {cropping && photo && <CropDialog photo={photo} onClose={() => setCropping(false)} />}
      {saving && <SaveDialog svgRef={svg} onClose={() => setSaving(false)} />}
      {replacement && (
        <ReplaceDialog
          inProgress={inProgress}
          onReplace={() => replaceWith(replacement.id, replacement.design)}
          onClose={() => setReplacement(null)}
        />
      )}
      {stops.length > 0 && <CheckDialog problems={stops} onFix={onFix} onClose={() => setStops([])} />}
      <Notice className={styles.notice} />
    </div>
  );
}
