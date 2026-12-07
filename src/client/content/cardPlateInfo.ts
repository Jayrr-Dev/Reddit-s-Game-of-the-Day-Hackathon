import { IMBUE_INFO } from '../../shared/game/describe';
import type {
  CardDef,
  CardType,
  MeleeEdge,
  RangedProjectile,
} from '../../shared/game/types';
import { CARD_LOOK } from './visuals';

// --- TYPES ---
/** Everything the type plate at the bottom of a card can name. */
export type CardPlateId = CardType | MeleeEdge | RangedProjectile;

// --- SUB-TYPE LABELS ---
/** Plate names for Melee edges and Range projectiles; card types use CARD_LOOK. */
const SUB_TYPE_LABEL: Readonly<Record<MeleeEdge | RangedProjectile, string>> = {
  sharp: 'Sharp',
  blunt: 'Blunt',
  arrow: 'Arrow',
  bolt: 'Bolt',
  other: 'Dart',
};

// --- CARD PLATE DESCRIPTIONS ---
/**
 * One source of truth for the hover/tap text on a card's type plate.
 * Each line is written around the class that owns the type:
 * Warrior charges in and knocks foes back, Archer wins from range,
 * Mage channels big spells, Hexer curses, controls and calls lightning.
 */
export const CARD_PLATE_DESCRIPTION: Readonly<Record<CardPlateId, string>> = {
  melee:
    'Warrior steel. **Charge** to close the gap, then hit what stands in front of you.',
  sharp: 'Warrior blade. Cuts deepest into foes with no Guard or Armor.',
  blunt: 'Warrior hammer. Crushes Guard and Armor and knocks foes back.',
  range: 'Archer shot. Strike from the back line before they reach you.',
  arrow: 'Archer arrow. Hits from afar, so keep your distance.',
  bolt: 'Heavy bolt. Slower to loose, but it punches through from range.',
  other: 'Small thrown dart. Light damage that carries a nasty effect.',
  magic: 'Mage spell. **Channel** to build power, then release a big blast.',
  curse: 'Hexer curse. Weaken, bind and control foes instead of trading blows.',
  defend: 'Raise Guard to soak the next hits. Every class needs a wall.',
  buff: 'Power yourself up for the turns ahead.',
  imbue: IMBUE_INFO.description,
  utility: 'A handy tool or potion: gain energy, restore HP or draw cards.',
  movement:
    'Warrior footwork. **Charge** forward or **Back Step** to pick your fight.',
};

// --- HELPERS ---
/** Plate id of a card: its Melee edge (Sharp by default) or Range projectile, else its type. */
export const cardPlateIdOf = (
  card: Pick<CardDef, 'type' | 'edge' | 'projectile'>
): CardPlateId => {
  if (card.type === 'melee') return card.edge ?? 'sharp';
  if (card.type === 'range') return card.projectile ?? 'arrow';
  return card.type;
};

/** True for a Melee edge or Range projectile rather than a whole card type. */
const isSubType = (id: CardPlateId): id is MeleeEdge | RangedProjectile =>
  id in SUB_TYPE_LABEL;

/** The word printed on the plate for a plate id. */
export const cardPlateLabelOf = (id: CardPlateId): string =>
  isSubType(id) ? SUB_TYPE_LABEL[id] : CARD_LOOK[id].typeName;
