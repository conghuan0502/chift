import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { Link } from '@/i18n/navigation';
import { CardArt } from '@/features/design/CardArt';
import { cardSize } from '@/features/design/cards';
import type { Idea } from '@/features/design/ideas';
import { Envelope, type EnvelopeStyle, envelopeSize } from './Envelope';
import styles from './Hero.module.css';

export interface HeroCardProps {
  idea: Idea;
  envelope: EnvelopeStyle;
  /** How far the envelope is open when nobody touches it, from 0 to 1. */
  rest: number;
  /** Degrees it lies askew in the pile. */
  tilt: number;
  /** Millimetres it lies below the others. */
  drop: number;
  /** Higher layers lie on top. */
  layer: number;
}

/** Cards at the far ends are off a phone's screen until they are swiped to. */
const EAGER = { eager: true };

/** One envelope in the pile. Its place never moves, only the face does, so the pointer cannot lose it. */
export function HeroCard({ idea, envelope, rest, tilt, drop, layer }: HeroCardProps) {
  const t = useTranslations();
  const card = cardSize(idea.design.card);
  const { width, height } = envelopeSize(card);
  const style = { '--w': width, '--h': height, '--tilt': `${tilt}deg`, '--drop': drop, '--layer': layer } as CSSProperties;
  return (
    <li data-place data-rest={rest} className={styles.place} style={style}>
      <Link href={{ pathname: '/studio', query: { idea: idea.id } }} aria-label={t('hero.startFrom', { title: t(`ideas.items.${idea.id}.title`) })} draggable={false}>
        <span data-face data-tilt={tilt} className={styles.face}>
          <Envelope card={card} look={envelope}>
            <CardArt design={idea.design} label="" sizing={EAGER} />
          </Envelope>
        </span>
      </Link>
    </li>
  );
}
