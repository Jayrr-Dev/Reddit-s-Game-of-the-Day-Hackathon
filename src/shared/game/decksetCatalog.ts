import { ALL_CARD_IDS, decksetExpansionOwner, getCard, isCardInPlay, type CardId } from './cards.ts';
import type { CardDef } from './types.ts';
import type { StarterName } from './starters.ts';

// --- ONE OWNER PER CARD ---
export const CORE_DECKSET_IDS = [
  'archerSet', 'rangerSet', 'meleeSet', 'bluntSet', 'rogueSet', 'assassinSet', 'magicSet', 'cursedSet',
  'guardSet', 'movementSet', 'imbueSet', 'otherSet',
] as const;

export const ELEMENTAL_DECKSET_IDS = ['fireSet', 'frostSet', 'lightningSet', 'healingSet'] as const;
export type FeaturedDecksetId = typeof CORE_DECKSET_IDS[number] | typeof ELEMENTAL_DECKSET_IDS[number];
const FEATURED = new Set<string>([...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]);
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;

// --- CLASS DECKSETS ---
/** The deck packs each class draws from: rewards matching and arena starting cards. */
export const CLASS_DECKSETS = {
  Warrior: ['meleeSet', 'bluntSet', 'guardSet'],
  Mage: ['magicSet', 'fireSet', 'frostSet', 'lightningSet', 'healingSet'],
  Hexer: ['cursedSet'],
  Archer: ['archerSet', 'rangerSet'],
} as const satisfies Record<StarterName, readonly FeaturedDecksetId[]>;

/** Shared packs any class can use (Training lists them as Generalized Decksets). */
export const GENERALIZED_DECKSET_IDS = ['guardSet', 'movementSet', 'healingSet'] as const satisfies readonly FeaturedDecksetId[];

/** True for a named collection rather than an overlapping practice filter. */
export const isFeaturedDeckset = (id: string): id is FeaturedDecksetId => FEATURED.has(id);

/** Minimum inventory per rarity, keyed by the number of planned Legendaries. */
export const DECKSET_RARITY_TARGETS = {
  1: [['common', 8], ['uncommon', 6], ['rare', 3], ['epic', 2], ['legendary', 1]],
  2: [['common', 12], ['uncommon', 10], ['rare', 5], ['epic', 3], ['legendary', 2]],
  3: [['common', 16], ['uncommon', 14], ['rare', 7], ['epic', 4], ['legendary', 3]],
} as const;

const TWO_LEGENDARY_DECKSETS: ReadonlySet<FeaturedDecksetId> = new Set([
  'archerSet', 'rangerSet', 'meleeSet', 'bluntSet', 'cursedSet', 'otherSet', 'magicSet',
]);

/** Starter and playtest shortcuts do not have rarity targets. */
export function plannedLegendaries(id: string): 0 | keyof typeof DECKSET_RARITY_TARGETS {
  if (!isFeaturedDeckset(id)) return 0;
  if (id === 'imbueSet') return 0; // Loot upgrades have no ordinary deckset rarity quotas.
  if (id === 'healingSet' || id === 'guardSet') return 3;
  if (id === 'movementSet') return 3; // Ultimate Instincts joins Demonlord's Assault and Bloodhound Step.
  if (id === 'fireSet') return 2; // Crimson Explosion joins Wraith Flamelance.
  return TWO_LEGENDARY_DECKSETS.has(id) ? 2 : 1;
}

// Explicitly choose a home for cross-theme signature cards; no aliases or duplicated slots.
const OWNERS: Readonly<Partial<Record<CardId, FeaturedDecksetId>>> = {
  sunspike: 'archerSet', stormPiercer: 'archerSet', thunderheadArrow: 'archerSet',
  winterbindArrow: 'rangerSet', chaosBarrage: 'rangerSet', rimeArrow: 'rangerSet',
  barbedVolley: 'rangerSet', wildVolley: 'rangerSet', scatterShot: 'rangerSet',
  venomDart: 'rangerSet', rainOfThorns: 'rangerSet', blackArrow: 'rangerSet',
  threadTheNeedle: 'rangerSet', retreatingShot: 'rangerSet', improvisedShot: 'rangerSet',
  berserker: 'meleeSet', battleFury: 'meleeSet', bloodlust: 'meleeSet',
  cycloneCleave: 'bluntSet', decimate: 'bluntSet', undyingHatred: 'bluntSet', hammerWindup: 'bluntSet', braceTheHammer: 'bluntSet',
  ironAdvance: 'movementSet', rimePassage: 'movementSet', instinct: 'movementSet',
  flurry: 'rogueSet', twinDaggers: 'rogueSet', cutpursesBreath: 'rogueSet', stormOfBlades: 'assassinSet', crimsonSever: 'assassinSet', redRefrain: 'assassinSet',
  spiritBomb: 'magicSet', fieldRation: 'otherSet', arcaneCascade: 'magicSet', darkSurge: 'magicSet', hexagonalMatrix: 'magicSet', protectionBarrier: 'magicSet', fallenDown: 'magicSet',
  doom: 'cursedSet', winterTithe: 'cursedSet', bane: 'cursedSet',
  thunderBulwark: 'guardSet', oathOfStone: 'guardSet',
  lifeThread: 'imbueSet', wardScript: 'imbueSet',
  firstLightSigil: 'imbueSet', keenEdge: 'imbueSet', wardRune: 'imbueSet', purifyingRune: 'imbueSet',
  steadyHand: 'otherSet', crosswindStep: 'movementSet', antidote: 'otherSet',
  wardingBolt: 'guardSet', repulse: 'movementSet',
  hexfire: 'cursedSet',
  cataclysm: 'fireSet', crownOfCinders: 'fireSet', cinderWard: 'fireSet', emberParry: 'fireSet',
  glacierSeal: 'frostSet', whiteout: 'frostSet', rimeSlash: 'frostSet',
  coldResolve: 'frostSet', thawingSalve: 'frostSet',
  fulgurHarpoon: 'lightningSet', stormBrand: 'lightningSet',
  saintWard: 'healingSet', pilgrimStep: 'healingSet', darkRenewal: 'healingSet',
  deadeye: 'archerSet', steadyAim: 'archerSet', sharpshooter: 'archerSet', eagleEye: 'imbueSet',
  rushPotion: 'movementSet', gravePact: 'healingSet', mendingWax: 'imbueSet',
  patientWax: 'imbueSet', gatheringWax: 'imbueSet', eclipseWax: 'imbueSet',
};

/** Resolve cards with clear primary jobs; deliberate cross-theme picks are handled above. */
function defaultOwner(card: CardDef): FeaturedDecksetId {
  const has = (...kinds: string[]) => card.effects.some(effect => kinds.includes(effect.kind));
  if (card.type === 'melee' && has('poison')) return 'rogueSet';
  if (card.type === 'melee' && has('bleed')) return 'assassinSet';
  if (card.type === 'imbue') return 'imbueSet';
  if (card.element === 'fire' || has('burn')) return 'fireSet';
  if (card.element === 'ice' || has('frost')) return 'frostSet';
  if (card.element === 'lightning' || has('shock', 'amplify')) return 'lightningSet';
  if (card.element === 'healing' || has('heal')) return 'healingSet';
  if (card.type === 'melee') return card.edge === 'blunt' ? 'bluntSet' : 'meleeSet';
  if (card.type === 'range') return 'archerSet';
  if (card.type === 'magic') return 'magicSet';
  if (card.type === 'curse') return 'cursedSet';
  if (card.type === 'movement' || has('rush', 'move', 'backStep')) return 'movementSet';
  if (card.type === 'defend' || has('guard', 'armor', 'protect', 'brace')) return 'guardSet';
  return 'otherSet';
}

/** A Basic or unavailable card never belongs to a featured reward collection. */
export function decksetOwnerOf(id: CardId): FeaturedDecksetId | undefined {
  const card = getCard(id);
  if (card.rarity === 'basic' || !isCardInPlay(id)) return undefined;
  return decksetExpansionOwner(id) ?? OWNERS[id] ?? defaultOwner(card);
}

/** Surface the real owned inventory rather than padding the list with shared cards. */
export function decksetPoolOf(id: FeaturedDecksetId): CardId[] {
  return RARITIES.flatMap(rarity =>
    ALL_CARD_IDS.filter(card => getCard(card).rarity === rarity && decksetOwnerOf(card) === id));
}
