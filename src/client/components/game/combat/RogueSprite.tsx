import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import atlas from '../../../assets/heroes/lowlands-rogue-throw.webp';
import './rogue.css';

export function RogueSprite({ action }: { action?: HeroAction | null | undefined }) {
  const throwing = action?.style === 'range' &&
    (action.moveName === 'Poisoned Dart' || action.moveName === 'Throwing Knives');

  return <div aria-hidden="true" data-rogue-sprite="" className="rogue-sprite"
    data-throwing={throwing || undefined}
    style={{ backgroundImage: `url("${atlas}")`, '--rogue-throw-time': `${HERO_ATTACK_MS}ms` } as CSSProperties}
  >
    <SpriteHitFace unit="rogue" attacking={throwing} />
  </div>;
}
