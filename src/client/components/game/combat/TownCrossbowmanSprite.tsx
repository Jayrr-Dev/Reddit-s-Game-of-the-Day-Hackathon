import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import idle from '../../../assets/heroes/regions/town-crossbowman.webp';
import atlas from '../../../assets/heroes/town-crossbowman-fire.webp';
import './town-crossbowman.css';

export function TownCrossbowmanSprite({ action }: { action?: HeroAction | null | undefined }) {
  return <div aria-hidden="true" data-town-crossbowman-sprite="" className="town-crossbowman-sprite"
    data-firing={action?.style === 'range' || undefined}
    style={{ '--crossbowman-atlas': `url("${atlas}")`, '--crossbowman-shot-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}>
    <img className="town-crossbowman-idle" src={idle} alt="" draggable={false} />
    <div className="town-crossbowman-poses" />
    {action?.style !== 'range' && <div className="town-crossbowman-face-box"><div><SpriteHitFace unit="crossbowman" /></div></div>}
  </div>;
}
