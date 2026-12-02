import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import atlas from '../../../assets/heroes/lowlands-bard.webp';
import './bard.css';

/** Front-facing lute performance for both of the Bard's songs. */
export function BardSprite({ action }: { action?: HeroAction | null | undefined }) {
  const strumming = action?.style === 'support' || action?.style === 'magic';
  return <div aria-hidden="true" data-bard-sprite="" className="bard-sprite" data-strumming={strumming || undefined}
    style={{ backgroundImage: `url("${atlas}")`, '--bard-strum-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}
  >
    <SpriteHitFace unit="bard" attacking={strumming} />
  </div>;
}
