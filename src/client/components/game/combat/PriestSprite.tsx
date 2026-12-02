import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import atlas from '../../../assets/heroes/lowlands-priest-cast.webp';
import { MagicCircle } from '../fx/MagicCircle';
import './priest.css';

/** Front-facing cast of the Priest's existing spells. */
export function PriestSprite({ action }: { action?: HeroAction | null | undefined }) {
  const casting = action?.style === 'support' || action?.style === 'magic';
  return <div aria-hidden="true" className="priest-sprite" data-casting={casting || undefined}
    style={{ backgroundImage: `url("${atlas}")`, '--priest-cast-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}
  >
    <SpriteHitFace unit="priest" attacking={casting} />
    {casting && <div className="priest-palm-seal"><MagicCircle complexity="large" seed={5} color="#ffe4a0" /></div>}
  </div>;
}
