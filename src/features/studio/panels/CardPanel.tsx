'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Carousel } from '@/components/Carousel';
import { Choice, Swatch } from '@/components/fields';
import { FrameIcon } from '@/components/icons';
import { CARD_COLOR_IDS, CARD_SIZE_IDS, cardColor, cardSize, type CardColorId } from '@/features/design/cards';
import { CardArt } from '@/features/design/CardArt';
import { type IdeaId, ideasFor } from '@/features/design/ideas';
import { LINE_COLOR_IDS, LINE_COLORS, LINE_IDS, type LineColorId, type LineId, lineColor, linesOf, visibleLineColor } from '@/features/design/lines';
import { useDesign } from '@/features/design/store';
import type { CardSettings, Design } from '@/features/design/types';
import { TourAgain } from '@/features/tour/TourAgain';
import { resizeCard } from '../actions';
import { useFeedback } from '../feedback';
import styles from './panels.module.css';

/** The middle of the card at real proportions, so the size of the squares can be compared. */
function LinePreview({ card }: { card: CardSettings }) {
  const { width, height } = cardSize(card);
  // The large fields only make sense as a whole.
  const view = card.lines === 'poster' ? { x: 0, y: 0, width, height } : { x: width / 2 - 30, y: height / 2 - 25, width: 60, height: 50 };
  // The preview is 40 pixels high. Thinner than this, the lines fade away.
  const thinnest = (view.height / 40) * (card.lines === 'poster' ? 0.7 : 0.25);
  return (
    <svg viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} className={styles.lines} data-whole={card.lines === 'poster' || undefined} aria-hidden>
      <rect {...view} fill={cardColor(card.color).hex} />
      <g stroke={lineColor(card)}>
        {linesOf(card).map(({ x1, y1, x2, y2, width: thickness }, i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={Math.max(thickness * 1.6, thinnest)} />
        ))}
      </g>
    </svg>
  );
}

export function CardPanel({ onIdea }: { onIdea: (id: IdeaId, design: Design) => void }) {
  const t = useTranslations();
  const ideas = ideasFor(useLocale());
  const card = useDesign((s) => s.card);
  const { setCard } = useDesign.getState();
  const { sayUndoable } = useFeedback();
  const resize = async (change: Parameters<typeof resizeCard>[0]) => {
    if (await resizeCard(change)) sayUndoable(t('studio.refitted'));
  };
  const { width, height } = cardSize(card);
  const inkOn = (color: CardColorId) => visibleLineColor(card.lineColor ?? 'blue', color);
  return (
    <>
      <Choice
        legend={t('cardPanel.size')}
        note={`${width} × ${height} mm`}
        value={card.size}
        options={CARD_SIZE_IDS.map((id) => ({ value: id, label: t(`names.sizes.${id}`) }))}
        onChange={(size) => void resize({ size })}
      />
      {card.size !== 'square' && (
        <Choice
          legend={t('cardPanel.direction')}
          look="icons"
          note={t(card.orientation === 'landscape' ? 'cardPanel.wide' : 'cardPanel.tall')}
          value={card.orientation}
          options={[
            { value: 'landscape', label: t('cardPanel.wide'), preview: <FrameIcon ratio={1.42} /> },
            { value: 'portrait', label: t('cardPanel.tall'), preview: <FrameIcon ratio={0.7} /> },
          ]}
          onChange={(orientation) => void resize({ orientation })}
        />
      )}
      <Choice<CardColorId>
        legend={t('cardPanel.background')}
        note={t(`names.colors.${card.color}`)}
        look="swatches"
        value={card.color}
        options={CARD_COLOR_IDS.map((id) => ({
          value: id,
          label: t(`names.colors.${id}`),
          preview: <Swatch color={cardColor(id).hex} texture={cardColor(id).texture} />,
        }))}
        onChange={(color) => setCard({ color, ...(card.lines && { lineColor: inkOn(color) }) })}
      />
      <Choice<LineId | 'none'>
        legend={t('cardPanel.lines')}
        look="shapes"
        value={card.lines ?? 'none'}
        options={(['none', ...LINE_IDS] as const).map((id) => ({
          value: id,
          label: t(`names.lines.${id}`),
          preview: <LinePreview card={{ ...card, lines: id === 'none' ? undefined : id, lineColor: inkOn(card.color) }} />,
        }))}
        onChange={(id) => setCard(id === 'none' ? { lines: undefined } : { lines: id, lineColor: inkOn(card.color) })}
      />
      {card.lines && (
        <Choice<LineColorId>
          legend={t('cardPanel.lineColor')}
          note={t(`names.lineColors.${card.lineColor ?? 'blue'}`)}
          look="swatches"
          value={card.lineColor ?? 'blue'}
          options={LINE_COLOR_IDS.map((id) => ({ value: id, label: t(`names.lineColors.${id}`), preview: <Swatch color={LINE_COLORS[id]} /> }))}
          onChange={(id) => setCard({ lineColor: id })}
        />
      )}
      <Carousel heading={<h2 className={styles.heading}>{t('cardPanel.ideasTitle')}</h2>} text={t('cardPanel.ideasText')}>
        {ideas.map((idea) => (
          <li key={idea.id}>
            <button type="button" className={styles.idea} data-tip={t(`ideas.items.${idea.id}.title`)} onClick={() => onIdea(idea.id, idea.design)}>
              <CardArt design={idea.design} label={t(`ideas.items.${idea.id}.title`)} className={styles.ideaArt} />
            </button>
          </li>
        ))}
      </Carousel>
      <TourAgain />
    </>
  );
}
