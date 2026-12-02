import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import atlas from '../../../assets/heroes/shieldmaiden-hammer.webp';
import './shieldmaiden.css';

/** Foot-registered ready, wind-up, strike and recovery poses in one WebP strip. */
export function ShieldmaidenSprite({ action }: { action?: HeroAction | null | undefined }) {
  return <div aria-hidden="true" data-shieldmaiden-sprite="" className="shieldmaiden-sprite"
    data-hammer-swing={action?.style === 'melee' || undefined}
    style={{ backgroundImage: `url("${atlas}")`, '--shieldmaiden-swing': `${HERO_ATTACK_MS}ms` } as CSSProperties}
  >
    <SpriteHitFace unit="shieldmaiden" attacking={action?.style === 'melee'} />
  </div>;
}
