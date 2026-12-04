import { describeDamageLine } from '../../../shared/game/describe';
import type { CardDef } from '../../../shared/game/types';
import { Glyph, type GlyphName } from './Glyph';
import { INTENT_LOOK } from '../../content/visuals';

const DAMAGE_LOOK = {
  blunt: { label: 'Blunt', glyph: 'hammer', tone: 'text-hp' },
  slash: { label: 'Slash', glyph: 'sword', tone: 'text-hp' },
  magic: { label: 'Magic', glyph: 'swirl', tone: 'text-magic' },
  projectile: { label: 'Projectile', glyph: INTENT_LOOK.range.glyph, tone: 'text-range' },
  fire: { label: 'Fire', glyph: 'flame', tone: 'text-burn' },
  ice: { label: 'Ice', glyph: 'iceCube', tone: 'text-frost' },
  lightning: { label: 'Lightning', glyph: 'bolt', tone: 'text-shock' },
  hex: { label: 'Hex', glyph: 'vomit', tone: 'text-hex' },
  generic: { label: '', glyph: 'sword', tone: '' },
} satisfies Record<string, { label: string; glyph: GlyphName; tone: string }>;

type DamageKind = keyof typeof DAMAGE_LOOK;
type DamageCard = Pick<CardDef, 'type' | 'edge' | 'element'> & Partial<Pick<CardDef, 'effects'>>;
const TYPED_DAMAGE = Object.keys(DAMAGE_LOOK).filter((kind): kind is Exclude<DamageKind, 'generic'> =>
  kind !== 'generic' && Object.hasOwn(DAMAGE_LOOK, kind)
);

/** Classify the damage without changing its combat rules. */
const damageKindOf = (card: DamageCard): DamageKind => {
  if (card.type === 'range') return 'projectile';
  if (card.type === 'melee') return card.edge === 'blunt' ? 'blunt' : 'slash';
  if (card.type === 'curse') return 'hex';
  if (card.type === 'magic') {
    const { element } = card;
    return element && element !== 'healing' ? element : 'magic';
  }
  return 'generic';
};

/** The compact line uses an icon instead of spelling out its damage type. */
export const damageRuleOf = (line: string, card?: DamageCard) => {
  const explicitKind = TYPED_DAMAGE.find(kind => line.startsWith(`${DAMAGE_LOOK[kind].label} Damage `));
  if (explicitKind) {
    const { label } = DAMAGE_LOOK[explicitKind];
    const text = line.slice(label.length + 1);
    const description = card?.effects?.some(effect => effect.kind === 'place' && effect.object === 'colossus')
      ? 'Kuromori hits all adjacent enemies for **' + text.slice('Damage '.length) + ' Blunt Damage**.'
      : describeDamageLine(text, label);
    return { kind: explicitKind, title: label + ' Damage', text, description };
  }
  if (!card || !line.startsWith('Damage ')) return undefined;
  const kind = damageKindOf(card);
  const { label } = DAMAGE_LOOK[kind];
  return { kind, title: label ? label + ' Damage' : 'Damage', text: line, description: describeDamageLine(line, label) };
};

/** Icon-only visually, with the damage type retained for screen readers. */
export const DamageIcon = ({ kind, isBuff = false, onParchment = false }: { kind: DamageKind; isBuff?: boolean; onParchment?: boolean }) => {
  const { glyph, label, tone } = DAMAGE_LOOK[kind];
  const showBuffArrow = isBuff && kind !== 'projectile';
  const isSpell = kind === 'magic' || kind === 'fire' || kind === 'ice' || kind === 'lightning';
  return <>
    <Glyph name={showBuffArrow ? 'buffUp' : glyph} className={`mr-0.5 inline size-[1em] align-[-0.1em] ${showBuffArrow ? (onParchment ? 'text-boosted' : 'text-heal') : tone} ${!isBuff && isSpell ? 'card-magic-icon' : !isBuff && tone ? 'drop-shadow-[0_0_0.7px_#1a100a]' : ''}`} />
    {label && <span className="sr-only">{label}{' '}</span>}
  </>;
};
