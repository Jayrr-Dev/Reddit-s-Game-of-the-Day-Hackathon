import { SpriteHitFace } from './SpriteHitFace';
import type { CSSProperties } from 'react';
import atlas from '../../../assets/heroes/lowlands-squire.webp';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import './squire.css';

const spriteStyle = {
  backgroundImage: `url("${atlas}")`,
  '--squire-swing-duration': `${HERO_ATTACK_MS}ms`,
} as CSSProperties;

export const SquireSprite = ({ action }: { action?: HeroAction | null | undefined }) => {
  const swinging = action?.style === 'melee';
  return (
    <div
      aria-hidden="true"
      className="squire-sprite"
      data-sword-swing={swinging ? 'true' : undefined}
      style={spriteStyle}
    >
      <SpriteHitFace unit="squire" attacking={swinging} />
    </div>
  );
};
