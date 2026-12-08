import { SPIRIT_BOMB_CHANNEL_TURNS } from './rules.ts';
// ===================================================================
// CARD CATALOG
// Every card in Villain Run, as data. Card text on screen is generated
// from these effects (see describe.ts), so the numbers here are the one
// source of truth for both the rules and the UI.
// ===================================================================

import { BOMB_CARDS } from './bombCards.ts';
import { EVENT_COMMON_UTILITY_CARDS } from './eventCommonUtilityCards.ts';
import { isLongRangeOn } from './features.ts';
import { createDecksetExpansion } from './decksetExpansion.ts';
import type {
  BuffId,
  Duration,
  CardDef,
  CardEffect,
  CardKeyword,
  CardPool,
  CardRarity,
  CardType,
  ImbuableEffect,
  ImbueGift,
  MagicElement,
  MeleeEdge,
} from './types.ts';

// --- EFFECT BUILDERS ---
// Short constructors keep the catalog readable and fully typed.
const hit = (amount: number, hits = 1): CardEffect => ({
  kind: 'damage',
  amount,
  hits,
  target: 'one',
});
/** Randomly: each of `hits` hits lands on a random hero it can reach. */
const hitRandomly = (amount: number, hits = 1): CardEffect => ({
  kind: 'damage',
  amount,
  hits,
  target: 'random',
});
const hitAll = (amount: number, hits = 1): CardEffect => ({
  kind: 'damage',
  amount,
  hits,
  target: 'all',
});
const hex = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'hex',
  amount,
  target,
});
const burn = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'burn',
  amount,
  target,
});
const poison = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'poison',
  amount,
  target,
});
const bleed = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'bleed',
  amount,
  target,
});
const shock = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'shock',
  amount,
  target,
});
/** Multiplies Shock already on every enemy. */
const amplifyShock = (factor: number): CardEffect => ({
  kind: 'amplify',
  status: 'shock',
  factor,
  target: 'all',
});
const weaken = (amount: number, target: 'one' | 'all' = 'one'): CardEffect => ({
  kind: 'weaken',
  amount,
  target,
});
const guard = (amount: number): CardEffect => ({ kind: 'guard', amount });
const wrath = (amount: number): CardEffect => ({ kind: 'wrath', amount });
/** A buff for the fight, or only for `duration` (this action, this turn). */
const buff = (
  which: BuffId,
  amount: number,
  duration?: Duration
): CardEffect => ({
  kind: 'buff',
  buff: which,
  amount,
  ...(duration ? { duration } : {}),
});
const protect: CardEffect = { kind: 'protect' };
const cleanse: CardEffect = { kind: 'cleanse' };
const draw = (amount: number): CardEffect => ({ kind: 'draw', amount });
const energy = (amount: number): CardEffect => ({ kind: 'energy', amount });
const heal = (amount: number): CardEffect => ({ kind: 'heal', amount });
const reap = (multiplier: number): CardEffect => ({ kind: 'reap', multiplier });
/** Imbues another card in hand with a keyword or an effect, for the battle. */
const imbue = (gift: ImbueGift): CardEffect => ({ kind: 'imbue', gift });
const giftHold: ImbueGift = { kind: 'keyword', keyword: 'hold' };
/** Channel N as an imbue: the spell seals for N turns and grows like a printed Channel. */
const energy1: ImbuableEffect = { kind: 'energy', amount: 1 };
const giftChannel = (channelTurns: number): ImbueGift => ({ kind: 'keyword', keyword: 'channel', channelTurns });
const giftOf = (effect: ImbuableEffect): ImbueGift => ({
  kind: 'effect',
  effect,
});
/** Pull N: drags the target hero up to N lines nearer. */
const pull = (rows: number, target?: 'all'): CardEffect => ({ kind: 'pull', rows, ...(target && { target }) });
/** Knockback N: shoves the target hero up to N lines back. */
const knockback = (rows: number, target?: 'all'): CardEffect => ({ kind: 'push', rows, ...(target && { target }) });
/** Push N uses the same forced movement without the bonus impact hit. */
export const push = (rows: number, target?: 'all'): CardEffect => ({
  kind: 'push', rows, noImpactDamage: true, ...(target && { target }),
});

/**
 * Optional card traits: keywords such as Hold, Piercing and Remove
 * (default none) and Target N (default 1).
 */
export type CardTraits = {
  projectile?: CardDef['projectile'];
  /** Explicit acquisition category for future neutral and unit reward cards. */
  pool?: CardPool;
  requiredKillsInOneHit?: number;
  costReductionPerKill?: number;
  keywords?: readonly CardKeyword[];
  pierceCount?: number;
  backlineOnly?: true;
  /** Only a Frontline unit can be aimed at; Lunge cannot widen it. */
  frontlineOnly?: true;
  laneSplitPull?: true;
  targetsAloft?: true;
  waitTurns?: number;
  lastingTurns?: number;
  hpCost?: number;
  hpCostPercent?: number;
  castFatigue?: number;
  releaseFatigue?: number;
  momentumBonus?: CardDef['momentumBonus'];
  repeatAfterPlay?: CardDef['repeatAfterPlay'];
  targets?: number;
  element?: MagicElement;
  elementOnHitAmount?: number;
  /** A Melee card's edge: Sharp or Blunt (cosmetic). */
  edge?: MeleeEdge;
  /** A card's own number of uses per run (default EXHAUST_USES; see uses.ts). */
  uses?: number;
  fixedUses?: true;
  lastingAfflictionDamagePercent?: number;
  /** Out of the pool (see CardDef.retired). */
  retired?: boolean;
  trainingOnly?: true;
  questOnly?: true;
};
const REMOVES: CardTraits = { keywords: ['remove'] };
/** Limited uses per run; the last play destroys the copy for the rest of the run. */
const EXHAUSTS: CardTraits = { keywords: ['exhaust'] };
const ONE_USE: CardTraits = { ...EXHAUSTS, uses: 1, fixedUses: true };
const FIRE: CardTraits = { element: 'fire' };
const ICE: CardTraits = { element: 'ice' };
/** Lightning magic: a yellow bolt on its type ribbon; it lays Shock. */
const LIGHTNING: CardTraits = { element: 'lightning' };
/** Healing magic: a green + on its type ribbon. */
const HEALING: CardTraits = { element: 'healing' };
/** Melee edges (cosmetic): blades slice, fists and hammers thud. */
const SHARP: CardTraits = { edge: 'sharp' };
const BLUNT: CardTraits = { edge: 'blunt' };
const PIERCES: CardTraits = { keywords: ['piercing'] };
const RAMPAGES: CardTraits = { keywords: ['rampage'] };
const DISTANCES: CardTraits = { keywords: ['distance'] };
const LONG_RANGES: CardTraits = { keywords: ['longRange'] };

/** Card types that can hit the back row (Melee only hits the front). */
const REACHING_TYPES: ReadonlySet<CardType> = new Set([
  'range',
  'magic',
  'curse',
]);

/** Builds a card definition. Reach comes from type; Imbue costs follow their own rarity ladder. */
const card = (
  name: string,
  type: CardType,
  cost: number,
  rarity: CardRarity,
  effects: CardEffect[],
  { keywords = [], targets = 1, pool, element, elementOnHitAmount, edge, projectile, uses, fixedUses, costReductionPerKill, requiredKillsInOneHit, pierceCount, backlineOnly, frontlineOnly, laneSplitPull, targetsAloft, waitTurns, lastingTurns, lastingAfflictionDamagePercent, hpCost, hpCostPercent, castFatigue, releaseFatigue, momentumBonus, repeatAfterPlay, retired, trainingOnly, questOnly }: CardTraits = {}
): CardDef => ({
  name,
  type,
  pool: type === 'imbue' || effects.some((effect) => effect.kind === 'imbue') ? 'neutral' : pool ?? 'player',
  cost: type !== 'imbue' ? cost : rarity === 'legendary' ? 4 : rarity === 'epic' ? 3 : rarity === 'rare' ? 2 : 1,
  rarity,
  effects,
  keywords: (type === 'imbue' ? keywords.filter(keyword => keyword !== 'unique') : keywords).concat(waitTurns ? [type === 'magic' ? 'channel' : 'wait'] : [], lastingTurns ? ['lasting'] : []),
  ...(pierceCount !== undefined ? { pierceCount } : {}),
  ...(backlineOnly && { backlineOnly }),
  ...(frontlineOnly && { frontlineOnly }),
  ...(laneSplitPull && { laneSplitPull }),
  ...(targetsAloft && { targetsAloft }),
  ...(waitTurns && { waitTurns }),
  ...(lastingTurns && { lastingTurns }),
  ...(lastingTurns && lastingAfflictionDamagePercent && { lastingAfflictionDamagePercent }),
  ...((hpCost || (!hpCostPercent && type === 'imbue' && rarity === 'epic' && !effects.some(effect => effect.kind === 'imbue' && effect.gift.kind === 'damageTrade'))) && { hpCost: hpCost ?? 2 }),
  ...(hpCostPercent && { hpCostPercent }),
  ...(castFatigue && { castFatigue }),
  ...(releaseFatigue && { releaseFatigue }),
  ...(momentumBonus && { momentumBonus }),
  ...(repeatAfterPlay && { repeatAfterPlay }),
  ...(element ? { element } : {}),
  ...(elementOnHitAmount === undefined ? {} : { elementOnHitAmount }),
  ...(edge ? { edge } : {}),
  ...(projectile ? { projectile } : {}),
  ...(requiredKillsInOneHit ? { requiredKillsInOneHit } : {}),
  ...(costReductionPerKill ? { costReductionPerKill } : {}),
  ...(uses ? { uses } : {}),
  ...(fixedUses && { fixedUses }),
  ...(trainingOnly && { trainingOnly }),
  ...(questOnly && { questOnly }),
  ...(retired ? { retired } : {}),
  reach: REACHING_TYPES.has(type),
  targets,
});

const SIN_REWARD: CardTraits = { questOnly: true };

const decksetExpansion = createDecksetExpansion(card);

// --- CATALOG ---
export const CARDS = {
  penumbra: card('Penumbra', 'movement', 2, 'legendary', [{ kind: 'backStep', rows: 2 }, { kind: 'cloak', amount: 1, untilNextAction: true }], { ...ONE_USE, keywords: ['exhaust', 'unique'], questOnly: true }),
  starhook: card('Starhook', 'magic', 3, 'legendary', [pull(2), hit(32)], { ...ONE_USE, questOnly: true }),
  hoarfrostFlask: card('Hoarfrost Flask', 'utility', 2, 'legendary', [guard(30)], { ...ONE_USE, ...ICE, questOnly: true }),
  ...EVENT_COMMON_UTILITY_CARDS,
  kilnWitness: card('Kiln Witness', 'utility', 3, 'legendary', [{ kind: 'place', count: 1, object: 'kilnWitness' }], { ...ONE_USE, questOnly: true }),
  shadeclutch: card('Hatch Shadeclutch', 'utility', 2, 'epic', [{ kind: 'place', count: 1, object: 'shadeclutch' }], { ...ONE_USE, questOnly: true }),
  sedgeSaint: card('Sedge Saint', 'utility', 2, 'epic', [{ kind: 'place', count: 1, object: 'sedgeSaint' }], { ...ONE_USE, questOnly: true }),
  brambleFamiliar: card('Bramble Familiar', 'utility', 3, 'legendary', [{ kind: 'place', count: 1, object: 'brambleFamiliar' }], { ...ONE_USE, uses: 3, questOnly: true }),
  lanternWhelp: card('Lantern Whelp', 'utility', 3, 'legendary', [{ kind: 'place', count: 1, object: 'lanternWhelp' }], { ...ONE_USE, questOnly: true }),
  cinderDecree: card('Cinder Decree', 'magic', 4, 'epic', [
    { kind: 'damage', amount: 32, hits: 1, target: 'all' },
    { kind: 'burn', amount: 10, target: 'all' },
  ], { element: 'fire', elementOnHitAmount: 0, questOnly: true, keywords: ['unique'] }),
  corruptedSun: card('Corrupted Sun', 'magic', 4, 'legendary', [
    { kind: 'burn', amount: 5, target: 'all' },
  ], { element: 'fire', lastingTurns: 20, questOnly: true, keywords: ['unique'] }),
  colossus: card('Kuromori Colossus', 'utility', 3, 'legendary', [{ kind: 'place', count: 1, object: 'colossus' }], { ...ONE_USE, questOnly: true, keywords: ['exhaust', 'unique'] }),
  chapelSentinel: card('Chapel Sentinel', 'utility', 2, 'epic', [{ kind: 'place', count: 1, object: 'chapelSentinel' }], { ...ONE_USE, questOnly: true }),
  cinderHound: card('Cinder Hound', 'utility', 2, 'epic', [{ kind: 'place', count: 1, object: 'cinderHound' }], { ...ONE_USE, questOnly: true }),
  cinderSutures: card('Cinder Sutures', 'utility', 1, 'epic', [{ kind: 'heal', amount: 8, percentMaxHp: true }, guard(5)], { ...ONE_USE, questOnly: true }),
  blackNote: card('Gravenote', 'utility', 0, 'legendary', [
    { kind: 'killLowerHp', target: 'one' },
  ], { ...ONE_USE, uses: 3, waitTurns: 8, questOnly: true }),
  goldenApple: card('Golden Apple', 'utility', 0, 'legendary', [
    { kind: 'heal', amount: 5, percentMaxHp: true },
    { kind: 'protect', tier: 1 },
  ], { ...ONE_USE, questOnly: true, lastingTurns: 20 }),
  enchantedGoldenApple: card('Enchanted Golden Apple', 'utility', 0, 'legendary', [
    { kind: 'protect', tier: 4 },
    { kind: 'heal', amount: 25, percentMaxHp: true },
  ], { ...ONE_USE, questOnly: true, lastingTurns: 4 }),
  // STARTER DECK
  arcaneBolt: card('Arcane Bolt', 'magic', 1, 'basic', [hit(9)], { waitTurns: 1 }),
  // Mage starter AoE (Sam, 2026-12-07): replaces Bash in the Mage starter deck.
  arcaneBurst: card('Arcane Burst', 'magic', 1, 'basic', [hitAll(5)]),
  // The old instant Arcane Bolt, kept retired as the plain 1-cost Magic hit the engine tests aim with.
  manaDart: card('Mana Dart', 'magic', 1, 'basic', [hit(6)], { retired: true }),
  // The old instant Longrange Soul Lance, kept retired for the engine tests that aim a big Magic hit.
  seerLance: card('Seer Lance', 'magic', 3, 'uncommon', [hit(52)], { keywords: ['longRange'], retired: true }),
  dispel: card('Dispel', 'magic', 2, 'uncommon', [
    { kind: 'dispel', amount: 1, target: 'one' },
    { kind: 'damage', amount: 5, target: 'one', hits: 1 },
  ]),
  massDisrupt: card('Mass Disrupt', 'curse', 2, 'rare', [{ kind: 'disrupt', amount: 5, target: 'all' }]),
  arrowShot: card('Arrow Shot', 'range', 1, 'basic', [hit(3, 2)]),
  boltShot: card('Bolt Shot', 'range', 2, 'basic', [hit(12)], { ...LONG_RANGES, projectile: 'bolt' }),
  backhand: card('Bash', 'melee', 1, 'basic', [hit(6)], { ...BLUNT, ...RAMPAGES }),
  // The old plain Bash (no Rampage), kept retired as the plain Melee hit the engine tests aim with.
  strike: card('Strike', 'melee', 1, 'basic', [hit(6)], { ...BLUNT, retired: true }),
  chargingBash: card('Charging Slash', 'melee', 1, 'basic', [hit(4)], { ...SHARP, keywords: ['charge'] }),
  darkCloak: card('Dark Cloak', 'defend', 1, 'basic', [guard(5)]),
  healingPotion: card(
    'Healing Potion',
    'utility',
    0,
    'basic',
    [heal(10)],
    { ...EXHAUSTS, uses: 3 }
  ),
  rushPotion: card(
    'Rush Potion',
    'utility',
    0,
    'common',
    [{ kind: 'rush', amount: 2 }],
    { keywords: ['exhaust'] }
  ),
  // Utility generally grants energy, restores HP, or draws cards. These tonics also Exhaust.
  antidote: card(
    'Antidote',
    'utility',
    0,
    'common',
    [cleanse, heal(6)],
    EXHAUSTS
  ),
  bloodmossTonic: card('Bloodmoss Tonic', 'utility', 1, 'rare', [heal(4)], { ...ONE_USE, lastingTurns: 3 }),
  galeTonic: card('Gale Tonic', 'utility', 1, 'rare', [{ kind: 'rush', amount: 1 }], { ...ONE_USE, lastingTurns: 3 }),
  bastionDraught: card('Bastion Draught', 'utility', 2, 'rare', [guard(6)], { ...ONE_USE, lastingTurns: 3 }),
  starheartElixir: card('Starheart Elixir', 'utility', 2, 'legendary', [energy(2)], { ...ONE_USE, lastingTurns: 3 }),
  swiftTonic: card(
    'Swift Tonic',
    'utility',
    0,
    'uncommon',
    [energy(2), draw(1)],
    EXHAUSTS
  ),
  // Hex triggers on reapplication, Disrupt, or forced displacement without consuming stacks.
  mourningCurse: card('Repelling Curse', 'curse', 1, 'basic', [hit(4), hex(1), push(1)]),
  // The old Mourning Curse, kept retired as the plain Hex 3 curse the engine tests aim with.
  mourningHex: card('Mourning Hex', 'curse', 1, 'basic', [hex(3)], { retired: true }),
  chainsOfGrief: card('Chains of Grief', 'curse', 1, 'common', [
    hit(3),
    { kind: 'pin', amount: 1, target: 'one' },
  ], { lastingTurns: 4 }),

  // COMMON
  cruelSlash: card(
    'Heart Lunge',
    'melee',
    1,
    'common',
    [hit(9), bleed(3)],
    { ...SHARP, keywords: ['charge'] }
  ),
  twinDaggers: card('Twin Daggers', 'melee', 0, 'common', [hit(3, 2), { kind: 'backStep' }], SHARP),
  boneWard: card('Bone Ward', 'defend', 1, 'common', [guard(8)]),
  whisperHex: card('Whisper Hex', 'curse', 0, 'common', [{ kind: 'disrupt', amount: 3, target: 'one' }]),
  lesserHex: card('Lesser Hex', 'curse', 0, 'common', [hex(1)]),
  vexingWord: card('Vexing Word', 'curse', 1, 'common', [
    { kind: 'vex', amount: 1, target: 'one' },
  ]),
  quickJab: card('Quick Jab', 'melee', 0, 'common', [hit(3), draw(1)], {
    ...RAMPAGES,
    ...BLUNT,
  }),
  sneer: card('Sneer', 'curse', 1, 'common', [guard(5), weaken(2), push(1)]),
  fortressOfSpite: card('Fortress of Spite', 'defend', 2, 'common', [
    guard(14),
  ]),
  sear: card('Flame Rush', 'melee', 2, 'common', [hit(5), burn(3)], { ...SHARP, keywords: ['charge'] }),
  cleave: card('Cleave', 'melee', 1, 'common', [hitAll(6)], { ...SHARP, keywords: ['charge'] }),
  spiteBolt: card('Spite Bolt', 'range', 0, 'common', [hit(6)], { ...DISTANCES, projectile: 'bolt' }),
  hurlAside: card('Hurl Aside', 'melee', 0, 'common', [hit(3), knockback(1)], BLUNT),
  grab: card('Grab Stab', 'melee', 0, 'common', [pull(1), hit(4)], SHARP),
  bulkSmash: card('Bulk Smash', 'melee', 2, 'uncommon', [pull(1), hit(6), knockback(2)], BLUNT),
  beckon: card('Beckon', 'curse', 0, 'common', [pull(2), weaken(1), hex(1)]),
  // The old Pull 1 Beckon, kept retired as the plain one-line Pull the engine tests aim with.
  lure: card('Lure', 'curse', 0, 'common', [pull(1), weaken(1), hex(1)], { retired: true }),
  repulse: card('Repulse', 'magic', 0, 'common', [hit(5), knockback(1)]),
  hexfire: card(
    'Hexfire',
    'magic',
    2,
    'common',
    [hex(2), burn(4)],
    FIRE
  ),
  barbedVolley: card('Barbed Volley', 'range', 1, 'common', [
    hit(2, 3),
    bleed(2),
  ], { repeatAfterPlay: { name: 'Reload', count: 1 } }),
  flurry: card('Flurry', 'melee', 0, 'common', [hit(3, 3)], SHARP),
  spikedGuard: card(
    'Spiked Guard',
    'melee',
    1,
    'common',
    [hit(5), guard(5), knockback(1)],
    BLUNT
  ),
  blackArrow: card(
    'Black Arrow',
    'range',
    2,
    'common',
    [hit(7), poison(6)],
    PIERCES
  ),
  retreatingShot: card(
    'Retreating Shot',
    'range',
    0,
    'common',
    [hit(3), guard(3)],
    DISTANCES
  ),
  wardingBolt: card(
    'Warding Bolt',
    'magic',
    1,
    'common',
    [{ kind: 'cleanse', amount: 2 }, shock(2), guard(4)],
    LIGHTNING
  ),
  // Both the hit and its Burn follow the selected target.
  chaosBolt: card(
    'Fire Bolt',
    'magic',
    1,
    'common',
    [burn(4)],
    FIRE
  ),
  // RANDOMLY: no aim, every hit picks its own hero.
  wildVolley: card('Wild Volley', 'range', 1, 'common', [hitRandomly(3, 4)]),
  // LIGHTNING: Shock only (no damage), and Overcharge to double it
  staticCharge: card(
    'Static Charge',
    'magic',
    0,
    'common',
    [shock(5)],
    LIGHTNING
  ),
  stormFront: card(
    'Storm Front',
    'magic',
    2,
    'uncommon',
    [shock(4, 'all')],
    LIGHTNING
  ),
  overcharge: card(
    'Overcharge',
    'magic',
    2,
    'uncommon',
    [amplifyShock(2)],
    LIGHTNING
  ),
  // IMBUE: grant another card in hand a keyword or an effect
  firstLightSigil: card('First Light Sigil', 'imbue', 1, 'rare', [imbue({ kind: 'keyword', keyword: 'opening' })]),
  holdFast: card('Hold Fast', 'imbue', 0, 'common', [imbue(giftHold)], { retired: true }),
  barbedTip: card('Barbed Tip', 'imbue', 2, 'rare', [
    imbue({ kind: 'keyword', keyword: 'piercing', pierceCount: 1 }),
  ]),
  emberRune: card('Ember Rune', 'imbue', 2, 'epic', [
    imbue(giftOf({ kind: 'burn', amount: 3, target: 'one' })),
  ]),
  // CHANNEL WAX (Sam, 2026-12-07): any damage card (or an instant Magic spell) gains Channel N; rarer wax, longer Channel.
  patientWax: card('Patient Wax', 'imbue', 2, 'rare', [imbue(giftChannel(1))]),
  gatheringWax: card('Gathering Wax', 'imbue', 3, 'epic', [imbue(giftChannel(2))], { hpCost: 2 }),
  // The release refunds 1 Energy, so the long seal still feeds the Mage's next turn.
  eclipseWax: card('Eclipse Wax', 'imbue', 4, 'legendary', [imbue(giftChannel(3)), imbue(giftOf(energy1))]),
  keenEdge: card('Keen Edge', 'imbue', 1, 'common', [
    imbue(giftOf({ kind: 'damage', amount: 2, hits: 1, target: 'one' })),
  ]),
  // BLEED with no blow: opens wounds that every later hit tears at.
  hemorrhage: card('Call Banshees', 'curse', 0, 'uncommon', [{ kind: 'hex', amount: 1, target: 'random', hits: 3 }], { waitTurns: 2 }),
  // Ids venomCoat/venomDart stay for old saves; both lay Poison (Venom is its own status).
  venomCoat: card('Poison Coat', 'imbue', 1, 'common', [
    imbue(giftOf({ kind: 'poison', amount: 4, target: 'one' })),
  ]),
  // AFFLICTIONS: one card each for Poison, Frost, Shock and Enfeeble
  sapStrength: card('Sap Strength', 'curse', 1, 'common', [
    { kind: 'enfeeble', target: 'one' },
    hex(1),
  ]),
  sap: card('Sap', 'curse', 2, 'uncommon', [
    { kind: 'enfeeble', target: 'one', times: 3 },
  ]),
  venomDart: card('Poison Dart', 'range', 1, 'common', [hit(3), poison(8)], { projectile: 'other' }),
  frostBolt: card('Rime Salvo', 'magic', 1, 'common', [hit(2, 2)], { ...ICE, elementOnHitAmount: 4 }),
  // HEALING SPELLS
  mend: card('Mend', 'magic', 2, 'common', [{ kind: 'heal', amount: 10, percentMaxHp: true }], HEALING),
  curaga: card('Curaga', 'magic', 3, 'legendary', [{ kind: 'heal', amount: 15, percentMaxHp: true }],
    { ...HEALING, ...REMOVES, waitTurns: 5 }),
  siphonBolt: card(
    'Siphon Bolt',
    'magic',
    0,
    'uncommon',
    [hit(4), heal(4)],
    HEALING
  ),
  darkRenewal: card(
    'Dark Renewal',
    'magic',
    1,
    'rare',
    [heal(14), cleanse],
    HEALING
  ),
  serratedSlash: card(
    'Serrated Slash',
    'melee',
    2,
    'common',
    // Sweeps the whole Frontline (Sam, 2026-12-05).
    [hitAll(4), shock(4, 'all')],
    SHARP
  ),
  // Fight-long buffs. One type each, so they hit harder than Wrath per
  // stack; Hone and Surge are a bit bigger because fewer cards use them.
  // TARGET N: pick a hero per shot (the same one again is fine)
  scatterShot: card('Scatter Shot', 'range', 1, 'common', [hit(3)], {
    targets: 3, repeatAfterPlay: { name: 'Reload', count: 1 },
  }),
  forkedBolt: card('Forked Bolt', 'magic', 1, 'common', [hit(4), shock(2)], {
    ...LIGHTNING,
    targets: 2,
  }),
  reapingCuts: card('Reaping Cuts', 'melee', 1, 'common', [hit(4), bleed(2)], {
    targets: 2,
    ...SHARP,
  }),
  bloodlust: card(
    'Bloodlust',
    'buff',
    3,
    'common',
    [buff('might', 2)],
    REMOVES
  ),
  // MAGIC SET IDENTITY: Channel spells fuel more spells (Dark Surge pays per active Channel).
  darkSurge: card('Dark Surge', 'magic', 1, 'common', [{ kind: 'energy', amount: 1, perActiveChannel: true }]),
  crimsonExplosion: card('Crimson Explosion', 'magic', 5, 'legendary', [{ kind: 'burn', amount: 30, target: 'all' }], { ...FIRE, waitTurns: 5, releaseFatigue: 3 }),
  fallenDown: card('Fallen Down', 'magic', 5, 'epic', [{ kind: 'damage', amount: 60, hits: 1, target: 'one' }], { waitTurns: 5, releaseFatigue: 3 }),
  hexagonalMatrix: card('Hexagonal Matrix', 'magic', 3, 'epic', [{ kind: 'buff', buff: 'invincible', amount: 1, perActiveChannel: true }]),
  deadeye: card('Deadeye', 'buff', 1, 'common', [buff('hone', 3)], REMOVES),
  adrenaline: card('Adrenaline', 'movement', 0, 'common', [
    { kind: 'rush', amount: 2 }, draw(1),
  ]),
  jump: card('Jump', 'movement', 1, 'common', [{ kind: 'momentum' }, guard(8)]),
  followUp: card('Follow Up', 'movement', 1, 'common', [{ kind: 'move', amount: 1 }, { kind: 'rush', amount: 1 }]),
  chargeForward: card('Charge Forward', 'movement', 0, 'common', [{ kind: 'charge' }]),
  retreat: card('Retreat', 'movement', 0, 'common', [{ kind: 'backStep' }, guard(5)]),
  evasiveStep: card('Evasive Step', 'movement', 1, 'common', [
    { kind: 'rush', amount: 1 },
    guard(8),
  ]),
  quickFootwork: card('Quick Footwork', 'movement', 2, 'uncommon', [
    { kind: 'rush', amount: 2 },
    draw(2), { kind: 'buff', buff: 'parry', amount: 2 },
  ]),
  instinct: card('Quick Instincts', 'buff', 1, 'uncommon', [buff('instinct', 1), draw(1)]),
  bane: card('Cursed Bane', 'buff', 1, 'uncommon', [buff('bane', 1)], REMOVES),
  plateArmor: card(
    'Plate Armor',
    'buff',
    2,
    'uncommon',
    [{ kind: 'armor', amount: 2 }],
    REMOVES
  ),
  // Curse the target first so the pull can trigger the freshly applied Hex.
  forcePull: card('Force Pull', 'curse', 1, 'uncommon', [hex(2), pull(2)]),
  forcePush: card('Force Push', 'curse', 1, 'uncommon', [knockback(2), hex(2)]),
  convergence: card('Convergence', 'curse', 2, 'rare', [pull(2, 'all'), hex(3, 'all')]),
  divergence: card('Divergence', 'curse', 2, 'rare', [knockback(2, 'all'), hex(3, 'all')]),
  // Throws a hero off its plan: its next move becomes a random one.
  scramble: card('Shuffle', 'curse', 1, 'uncommon', [{ kind: 'shuffle' }, hex(2)], { targets: 2 }),
  sharpshooter: card(
    'Sharpshooter',
    'buff',
    2,
    'uncommon',
    [buff('sharpshooter', 3)],
    REMOVES
  ),
  // TIMED BUFFS: cheaper or bigger, but they wear off
  steadyAim: card('Steady Aim', 'buff', 0, 'common', [
    buff('hone', 4, 'action'),
  ]),
  battleFury: card('Battle Fury', 'buff', 0, 'common', [
    buff('might', 3, 'turn'),
  ]),
  bulwark: card('Bulwark', 'buff', 2, 'common', [protect]),
  standFirm: card('Stand Firm', 'defend', 0, 'common', [
    guard(5),
    { kind: 'brace', amount: 1 },
  ]),
  ironRune: card('Iron Rune', 'imbue', 0, 'common', [
    imbue(giftOf({ kind: 'brace', amount: 1 })),
  ]),
  purge: card('Cleansing Draught', 'utility', 0, 'common', [cleanse], { ...ONE_USE, keywords: ['exhaust', 'hold'] }),
  ironHide: card(
    'Iron Hide',
    'defend',
    1,
    'common',
    [guard(6), buff('reinforce', 2)],
    REMOVES
  ),

  // UNCOMMON
  wardRune: card('Ward Rune', 'imbue', 0, 'uncommon', [
    imbue(giftOf({ kind: 'guard', amount: 5 })),
  ]),
  purifyingRune: card('Purifying Rune', 'imbue', 0, 'uncommon', [
    imbue(giftOf({ kind: 'cleanse' })),
  ]),
  lastRites: card('Last Rites', 'imbue', 0, 'uncommon', [
    imbue({ kind: 'keyword', keyword: 'remove' }),
  ], { retired: true }),
  redMist: card('Red Mist', 'imbue', 0, 'uncommon', [
    imbue({ kind: 'keyword', keyword: 'rampage' }),
  ]),
  vanish: card('Vanish', 'imbue', 0, 'uncommon', [
    imbue({ kind: 'keyword', keyword: 'distance' }),
  ]),
  eagleEye: card('Eagle Eye', 'imbue', 0, 'uncommon', [
    imbue({ kind: 'keyword', keyword: 'longRange' }),
  ]),
  reap: card('Reap', 'curse', 1, 'uncommon', [reap(2)]),
  // Reap on every enemy (no aim), then shoves every enemy back two rows.
  forceReap: card('Force Reap', 'curse', 2, 'epic', [{ kind: 'reap', multiplier: 2, target: 'all' }, { kind: 'push', rows: 2, target: 'all' }]),
  cryobomb: card('Cryobomb', 'magic', 2, 'epic', [{ kind: 'place', count: 1, object: 'cryobomb' }], { ...ICE, trainingOnly: true }),
  iceBeacon: card('Glacial Monolith', 'magic', 2, 'rare', [{ kind: 'place', count: 1, object: 'iceBeacon' }], { ...ICE, trainingOnly: true }),
  iceWard: card('Siege Ward', 'magic', 1, 'uncommon', [{ kind: 'place', count: 1, object: 'iceWard' }], { ...ICE, trainingOnly: true }),
  iceBenny: card('Ice Benny', 'magic', 1, 'uncommon', [{ kind: 'place', count: 1, object: 'iceBenny' }], { ...ICE, trainingOnly: true }),
  iceGolem: card('Ice Golem', 'magic', 2, 'epic', [{ kind: 'place', count: 1, object: 'iceGolem' }], { ...ICE, waitTurns: 2, trainingOnly: true }),
  iceWall: card('Ice Rampart', 'magic', 2, 'rare', [{ kind: 'place', count: 3, object: 'iceWall' }], { ...ICE, trainingOnly: true }),
  spikeTrap: card('Spike Trap', 'utility', 1, 'uncommon', [{ kind: 'place', count: 1, object: 'spikeTrap' }], { ...ONE_USE, trainingOnly: true }),
  snareTrap: card('Snare Trap', 'utility', 1, 'uncommon', [{ kind: 'place', count: 1, object: 'snareTrap' }], { ...ONE_USE, trainingOnly: true }),
  emberTrap: card('Ember Trap', 'utility', 1, 'rare', [{ kind: 'place', count: 1, object: 'emberTrap' }], { ...ONE_USE, trainingOnly: true }),
  explodingBarrel: card('Exploding Barrel', 'utility', 2, 'rare', [{ kind: 'place', count: 1, object: 'explodingBarrel' }], { ...ONE_USE, trainingOnly: true }),
  seethe: card('Seethe', 'utility', 0, 'uncommon', [wrath(1)], { ...EXHAUSTS, uses: 3, fixedUses: true }),
  impale: card('Impale', 'melee', 2, 'uncommon', [hit(10), bleed(4)], {
    ...PIERCES,
    ...SHARP,
  }),
  ruin: card('Ruin', 'melee', 3, 'uncommon', [hit(16), knockback(2)], {
    ...BLUNT,
  }),
  coldResolve: card('Iron Winter', 'defend', 1, 'uncommon', [
    guard(9),
    draw(2),
  ]),
  weakeningGaze: card('Weakening Gaze', 'curse', 2, 'uncommon', [
    weaken(2, 'all'),
    hex(1, 'all'),
    draw(1),
  ]),
  bloodPact: card('Blood Pact', 'utility', 0, 'uncommon', [energy(2), buff('might', 1)], ONE_USE),
  stormOfBlades: card(
    'Storm of Blades',
    'melee',
    4,
    'uncommon',
    [hit(3, 4)],
    { ...SHARP, keywords: ['penetrate'] }
  ),
  plague: card('Plague', 'curse', 4, 'uncommon', [hex(4, 'all')]),
  darkBulwark: card('Dark Bulwark', 'defend', 2, 'uncommon', [
    guard(10),
    wrath(1),
  ]),
  drain: card('Drain', 'melee', 1, 'uncommon', [hit(6), heal(3)], SHARP),
  shadowBarrage: card('Shadow Barrage', 'magic', 1, 'uncommon', [hit(3, 4)]),
  rainOfThorns: card(
    'Rain of Thorns',
    'range',
    3,
    'uncommon',
    [hitAll(5), poison(4, 'all')],
    LONG_RANGES
  ),
  soulLance: card('Soultraak', 'magic', 1, 'uncommon', [hit(30)], {
    pierceCount: 2, keywords: ['piercing'], waitTurns: 2,
  }),
  tyrantsStance: card(
    "Tyrant's Draught",
    'utility',
    1,
    'uncommon',
    [buff('might', 2), buff('reinforce', 2)],
    ONE_USE
  ),

  // RARE
  siegeBlast: card('Siege Blast', 'melee', 3, 'rare', [hitAll(12), { kind: 'push', rows: 2, target: 'all' }], {

    ...BLUNT,
    ...RAMPAGES,
  }),
  cataclysm: card(
    'Cataclysm',
    'magic',
    3,
    'epic',
    [burn(15, 'all')],
    {
      ...FIRE,
      waitTurns: 2,
      lastingTurns: 3,
    }
  ),
  vengeance: card('Brittle Vengeance', 'utility', 2, 'rare', [wrath(3)], ONE_USE),
  gravePact: card('Grave Pact', 'buff', 2, 'rare', [heal(8)], REMOVES),
  // LEGENDARY: the rarest offers (see RARITY_ODDS)
  cycloneCleave: card('Cyclone Cleave', 'melee', 3, 'legendary', [hitAll(12, 5), { kind: 'strained', amount: 2 }], {
    ...BLUNT,
    ...RAMPAGES,
  }),
  decimate: card('Decimate', 'melee', 4, 'epic', [hit(50)], {
    ...BLUNT,
    ...RAMPAGES,
    costReductionPerKill: 1,
  }),
  doom: card('Doom', 'curse', 3, 'legendary', [{ kind: 'randomCurses', amount: 33, target: 'one' }], REMOVES),
  berserker: card(
    'Berserker',
    'buff',
    2,
    'legendary',
    [buff('berserker', 1, 'battle')],
    { keywords: ['enchant', 'remove'] }
  ),
  undyingHatred: card('Undying Hatred', 'buff', 3, 'rare', [buff('might', 3), { kind: 'momentum' }]),
  ascendance: card(
    'Ascendance',
    'utility',
    2,
    'rare',
    [buff('might', 3), buff('surge', 3)],
    ONE_USE
  ),
  emberArrow: card('Ember Arrow', 'range', 0, 'common', [hit(4), burn(2)], FIRE),
  rimeArrow: card('Hit and Run', 'range', 1, 'common', [hit(6), { kind: 'rush', amount: 1 }], { repeatAfterPlay: { name: 'Repeat', count: 1 } }),
  rimeSlash: card('Frost Cleaver', 'melee', 2, 'common', [hit(2, 2), knockback(1), { kind: 'frost', amount: 8, target: 'one' }], SHARP),
  iceFlurry: card('Sleet Barrage', 'magic', 3, 'uncommon', [hitAll(2, 2)], { ...ICE, elementOnHitAmount: 4 }),
  stormArrow: card('Storm Arrow', 'range', 0, 'common', [hit(4), shock(2)], LIGHTNING),
  siphonArrow: card('Siphon Arrow', 'range', 0, 'uncommon', [hit(4), heal(3)], HEALING),
  // Campaign answers have a first region; older issued reward logs keep their original pools.
  thawingSalve: card('Hardfrost Salve', 'utility', 0, 'uncommon', [cleanse, guard(8)], ONE_USE),
  witherTheRoots: card('Wither the Roots', 'curse', 1, 'uncommon', [hex(1, 'all')]),
  wardbreaker: card('Wardbreaker', 'melee', 2, 'rare', [{ kind: 'dispel', amount: 1, target: 'one' }, hit(18), { kind: 'backStep' }], { ...SHARP, keywords: ['charge'] }),
  siegeHook: card('Siege Hook', 'range', 2, 'uncommon', [pull(2), hit(8)], { ...PIERCES, pierceCount: 1 }),
  skyAnchor: card('Sky Anchor', 'magic', 2, 'rare', [pull(2), hit(18), { kind: 'pin', amount: 1, target: 'one' }]),
  cinderWard: card('Cinder Ward', 'buff', 0, 'common', [cleanse, guard(7)]),
  starLance: card('Star Lance', 'magic', 4, 'uncommon', [hit(78)], { waitTurns: 1 }),
  crownOfCinders: card('Crown of Cinders', 'buff', 3, 'epic', [buff('empower', 1)], { lastingTurns: 4, keywords: ['remove'] }),
  sunderingBlow: card('Sundering Blow', 'melee', 5, 'legendary', [hit(50), knockback(4)], { ...BLUNT, ...RAMPAGES }),
  // CARD SET FINISHERS: each answers a distinct fight pattern.
  sunspike: card('Angelkiller Bolt', 'range', 5, 'legendary', [hit(100), { kind: 'strained', amount: 2 }], {
    projectile: 'bolt',
    pierceCount: 5, keywords: ['piercing', 'longRange'],
  }),
  winterbindArrow: card('Demon Army Volley', 'range', 3, 'legendary', [hitRandomly(9, 9)], {
    waitTurns: 1, lastingTurns: 3,
  }),
  fulgurHarpoon: card('Fulgur Harpoon', 'range', 3, 'epic', [pull(2), hit(18)], {
    projectile: 'bolt',
    ...LIGHTNING, keywords: ['unique', 'distance'],
  }),
  glacierSeal: card('Glacier Seal', 'defend', 2, 'epic', [guard(7), protect], {
    keywords: ['unique'],
  }),
  winterTithe: card('Panic', 'curse', 2, 'legendary', [{ kind: 'shuffle', target: 'all' }, { kind: 'disrupt', amount: 2, target: 'all' }], {
    keywords: ['unique'], lastingTurns: 3,
  }),
  stormBrand: card('Land of Storms', 'magic', 3, 'legendary', [{ kind: 'shock', amount: 10, target: 'random', hits: 3 }], {
    ...LIGHTNING, waitTurns: 1, lastingTurns: 3,
  }),
  thunderBulwark: card('Grow Dragonscales', 'defend', 2, 'legendary', [guard(10), { kind: 'brace', amount: 10 }, buff('reinforce', 1)], {
    keywords: ['unique'],
  }),
  saintWard: card('Saint Ward', 'defend', 3, 'legendary', [
    { kind: 'protect', tier: 1 }, { kind: 'heal', amount: 5, percentMaxHp: true },
  ], {
    waitTurns: 1, lastingTurns: 4,
  }),
  oathOfStone: card('Adamantine Cloak', 'defend', 2, 'legendary', [guard(10), { kind: 'armor', amount: 7 }], {
    keywords: ['unique', 'remove'],
  }),
  pilgrimStep: card('Angel Heart Elixir', 'utility', 1, 'legendary', [
    { kind: 'heal', amount: 8, percentMaxHp: true },
  ], { ...ONE_USE, uses: 2, lastingTurns: 10 }),
  ironAdvance: card("Demonlord's Assault", 'movement', 2, 'legendary', [
    { kind: 'charge', rows: 2 }, { kind: 'momentum', doubleDamage: true },
    { kind: 'strained', amount: 2 },
  ]),
  crosswindStep: card('Bloodhound Step', 'movement', 1, 'legendary', [{ kind: 'rush', amount: 6 }], {
    keywords: ['unique', 'remove'],
  }),
  lifeThread: card('Life Thread', 'imbue', 1, 'legendary', [
    imbue(giftOf({ kind: 'heal', amount: 13 })),
  ]),
  crownEtching: card('Crown Etching', 'imbue', 2, 'legendary', [
    imbue(giftOf({ kind: 'damage', amount: 5, hits: 1, target: 'one' })), imbue({ kind: 'keyword', keyword: 'piercing', pierceCount: 2 }),
  ]),
  wardScript: card('Ward Script', 'imbue', 1, 'legendary', [
    imbue(giftOf({ kind: 'guard', amount: 12 })), imbue(giftOf({ kind: 'brace', amount: 2 })),
  ]),
  steadyHand: card('Steady Hand', 'utility', 1, 'epic', [draw(3)], {
    ...ONE_USE, uses: 2, keywords: ['unique', 'exhaust'],
  }),
  fieldRation: card('Field Ration', 'utility', 0, 'epic', [energy(2), draw(1), heal(8)], {
    ...ONE_USE, keywords: ['unique', 'exhaust'],
  }),

  // DRAFT GLUE: low-cost answers that do not depend on landing a Legendary.
  mirrorWard: card('Mirror Ward', 'defend', 0, 'uncommon', [guard(5), buff('reflect', 1)]),
  thornMail: card('Thorn Mail', 'defend', 3, 'rare', [guard(6), buff('thorns', 3)], { keywords: ['remove'] }),
  foldingGuard: card('Folding Guard', 'defend', 1, 'common', [guard(6), draw(1)]),
  threadTheNeedle: card('Thread the Needle', 'range', 0, 'common', [hit(3), draw(1)]),
  // ARCHER STARTERS (Sam, 2026-12-07): the Archer's answers to Cleave and Repulse.
  arrowRain: card('Arrow Rain', 'range', 1, 'common', [hitAll(5)]),
  // Archer starter (Sam, 2026-12-07): five arrows, each on a random reachable hero.
  volley: card('Volley', 'range', 2, 'basic', [hitRandomly(3, 5)]),
  repellingShot: card('Repelling Shot', 'range', 1, 'common', [hit(6), knockback(1)]),
  hookAndFade: card('Hook and Fade', 'movement', 1, 'uncommon', [{ kind: 'backStep' }, guard(10)]),
  groundedBolt: card('Grounded Bolt', 'range', 2, 'uncommon', [hit(9), knockback(1), { kind: 'pin', amount: 1, target: 'one' }], { projectile: 'bolt' }),
  unweave: card('Unweave', 'magic', 2, 'uncommon', [{ kind: 'dispel', amount: 1, target: 'one' }, cleanse]),
  protectionBarrier: card('Protection Barrier', 'magic', 1, 'uncommon', [{ kind: 'guard', amount: 6, perActiveChannel: true }]),
  clearMind: card('Clear Mind', 'utility', 0, 'common', [cleanse, draw(1)], ONE_USE),

  // EPIC: mid-campaign counter tools, not raw-stat upgrades to basic attacks.
  emberParry: card('Ember Parry', 'defend', 2, 'common', [guard(12), { kind: 'buff', buff: 'retaliate', amount: 3, retaliateWith: 'burn' }]),
  rimePassage: card('Rime Passage', 'movement', 1, 'epic', [{ kind: 'backStep' }, cleanse, guard(8)]),
  mendingWax: card('Mending Wax', 'imbue', 1, 'epic', [imbue(giftOf({ kind: 'cleanse' })), imbue(giftOf({ kind: 'heal', amount: 5 }))]),
  thunderheadArrow: card('Thunderhead Arrow', 'range', 2, 'epic', [hit(9), shock(5)], {
    ...LIGHTNING, ...PIERCES, pierceCount: 1,
  }),
  sunderSigil: card('Calamity', 'curse', 2, 'epic', [{ kind: 'hex', amount: 3, target: 'random', hits: 3 }], { lastingTurns: 3 }),
  rampartRend: card('Rampart Rend', 'melee', 4, 'epic', [hit(17), knockback(1), guard(8)], BLUNT),

  whisperblade: card('Whisperblade', 'melee', 0, 'common', [hit(1), bleed(3), draw(1)], { ...SHARP, keywords: ['penetrate'] }),

  cutpursesBreath: card("Cutpurse's Breath", 'utility', 0, 'uncommon', [energy(2)], { ...ONE_USE, uses: 2 }),
  crimsonSever: card('Blood Burst', 'melee', 2, 'epic', [{ kind: 'reap', multiplier: 2, consumeBleed: true }], { ...SHARP, repeatAfterPlay: { name: 'Return', count: 1 } }),

  // MELEE SETUPS AND PAYOFFS
  hammerWindup: card('Hammer Windup', 'movement', 0, 'common', [{ kind: 'momentum' }]),
  braceTheHammer: card('Brace the Hammer', 'defend', 1, 'uncommon', [guard(9), { kind: 'momentum' }]),
  faultlineTap: card('Faultline Tap', 'melee', 1, 'common', [hitAll(2), knockback(1, 'all')], BLUNT),
  windwardCut: card('Windward Cut', 'melee', 1, 'common', [hit(9), { kind: 'backStep' }], { ...SHARP, momentumBonus: { kind: 'draw', amount: 1 } }),
  razorsReturn: card('Razor’s Return', 'melee', 1, 'uncommon', [pull(1), hit(6)], { ...SHARP, momentumBonus: { kind: 'guard', amount: 5 } }),

  hammerPursuit: card('Hammer Pursuit', 'melee', 2, 'rare', [knockback(1), { kind: 'charge' }, hit(4)], { ...BLUNT, targets: 2 }),

  // WRAITH SIGNATURES: strong payoffs bought with health, time, or a single use.
  bloodTithe: card('Cursed Doll', 'curse', 2, 'epic', [hex(3), { kind: 'pin', amount: 1, target: 'one' }], { hpCost: 8, lastingTurns: 3 }),
  funeralStar: card('Funeral Star', 'magic', 5, 'epic', [burn(30, 'all')], { ...FIRE, waitTurns: 3, keywords: ['remove'] }),
  lastBastion: card('Last Bastion', 'defend', 3, 'epic', [guard(24), { kind: 'brace', amount: 2 }], REMOVES),

  spiritBomb: card('Soul Bomb', 'magic', 2, 'legendary', [{ kind: 'damage', target: 'one', amount: 20, hits: 1, cryobombGrid: true }], {
    keywords: ['unique', 'remove'], waitTurns: SPIRIT_BOMB_CHANNEL_TURNS,
  }),
  chaosBarrage: card('Chaos Barrage', 'range', 1, 'legendary', [{ kind: 'random', amount: 3, hits: 6, baseDamage: 2 }], {
    projectile: 'arrow',
    repeatAfterPlay: { name: 'Repeat', count: 2 },
  }),

  // EXCLUSIVE SET SIGNATURES
  arcaneCascade: card('Arcane Storm', 'magic', 5, 'epic', [hitRandomly(30, 5)], { keywords: ['unique'], waitTurns: 3, lastingTurns: 4 }),
  // The old single-target Arcane Cascade (117, Channel 2), kept retired for the Channel engine tests.
  arcaneTorrent: card('Arcane Torrent', 'magic', 5, 'epic', [hit(117)], { keywords: ['unique'], waitTurns: 2, retired: true }),
  rimePrism: card('Rime Prism', 'magic', 2, 'legendary', [hit(3, 4)], { ...PIERCES, pierceCount: 2, retired: true }),
  whiteout: card('Whiteout', 'magic', 2, 'legendary', [{ kind: 'frost', amount: 10, target: 'all', fieldWide: true }], { element: 'ice', lastingTurns: 3 }),
  redRefrain: card('Assassinate', 'melee', 3, 'legendary', [{ kind: 'damage', amount: 0, hits: 2, target: 'one', fromAfflictions: true, consumeAfflictions: true }], SHARP),
  nightshadeDance: card('Nightshade Dance', 'melee', 3, 'legendary', [{ kind: 'damage', amount: 1, hits: 9, target: 'all', allRandomly: true }, poison(3, 'all')], { ...SHARP, keywords: ['penetrate'] }),
  adderJabs: card('Adder Jabs', 'melee', 0, 'common', [hit(2), poison(3)], { ...SHARP, targets: 2 }),
  shallowCuts: card('Shallow Cuts', 'melee', 0, 'common', [hit(2, 3), bleed(1)], { ...SHARP, keywords: ['penetrate'] }),
  venomFeint: card('Venom Feint', 'melee', 1, 'uncommon', [hitAll(1), poison(3, 'all'), guard(3)], SHARP),
  stormPiercer: card('Storm Piercer', 'range', 3, 'legendary', [hit(10), shock(20)], { ...LIGHTNING, pierceCount: 2, keywords: ['piercing', 'unique'], waitTurns: 1 }),
  improvisedShot: card('Improvised Shot', 'range', 1, 'uncommon', [hit(9), draw(1)]),
  shiverVolley: card('Shiver Volley', 'range', 2, 'legendary', [hit(3, 5), { kind: 'frost', amount: 12, target: 'one' }], { retired: true }),

  // SIN CARD SET: one Epic and one Legendary per quest line.
  sinGreedEpic: card('Gilded Advance', 'utility', 1, 'epic', [guard(7), energy(1)], { ...SIN_REWARD, ...ONE_USE }),
  sinGreedLegendary: card("King's Ransom", 'utility', 1, 'legendary', [energy(3), { kind: 'strained', amount: 2 }], { ...SIN_REWARD, ...ONE_USE }),
  sinSlothEpic: card('Stone Sleep', 'defend', 2, 'epic', [guard(13), { kind: 'protect', tier: 1, turns: 2 }], SIN_REWARD),
  sinSlothLegendary: card('Still as Stone', 'defend', 3, 'legendary', [guard(12)], { ...SIN_REWARD, lastingTurns: 3 }),
  sinEnvyEpic: card('Green Hunger', 'curse', 2, 'epic', [poison(18), { kind: 'disrupt', amount: 4, target: 'one' }], SIN_REWARD),
  sinEnvyLegendary: card('Mirror of Want', 'curse', 3, 'legendary', [], { ...SIN_REWARD, lastingTurns: 3, lastingAfflictionDamagePercent: 50 }),
  sinPrideEpic: card("King's Challenge", 'melee', 2, 'epic', [hit(10), guard(8), buff('might', 2)], { ...SIN_REWARD, ...SHARP }),
  sinPrideLegendary: card('Above All', 'melee', 4, 'legendary', [hitAll(6, 6)], { ...SIN_REWARD, ...SHARP, keywords: ['charge', 'rampage'] }),
  sinLustEpic: card('Silken Hex', 'curse', 2, 'epic', [bleed(7), weaken(2)], { ...SIN_REWARD, lastingTurns: 4 }),
  sinLustLegendary: card('Scarlet Promise', 'curse', 3, 'legendary', [bleed(8, 'all')], { ...SIN_REWARD, lastingTurns: 3 }),
  sinGluttonyEpic: card('Hungry Maw', 'curse', 2, 'epic', [hex(6), { kind: 'heal', amount: 8, percentMaxHp: true }], SIN_REWARD),
  sinGluttonyLegendary: card('Devour the Feast', 'melee', 3, 'legendary', [
    { kind: 'damage', amount: 6, hits: 1, target: 'one', healTargetMaxHpOnKill: true },
  ], { ...SIN_REWARD, ...SHARP, keywords: ['charge'] }),
  sinWrathEpic: card('Tantrum', 'melee', 2, 'epic', [hitAll(15), { kind: 'push', rows: 1, target: 'all' }], { ...SIN_REWARD, ...BLUNT, lastingTurns: 3 }),
  sinWrathLegendary: card('Wraith Ender', 'melee', 5, 'legendary', [hit(30), burn(10, 'all'), { kind: 'push', rows: 2, target: 'all' }], { ...SIN_REWARD, ...BLUNT }),

  ...decksetExpansion.cards,
  ...BOMB_CARDS,
} as const satisfies Record<string, CardDef>;

// --- MAGE HEAL USES ---
/**
 * Mage heal cards get Use N (Sam, 2026-12-07): plays counted per fight, the
 * last one Removes the copy until next fight. Small heals (9 or less) get 3,
 * bigger or percent heals get 2. One table so balance lives in one place;
 * Remove heals (already once per fight) are left out.
 */
export const MAGE_HEAL_FIGHT_USES: Readonly<Partial<Record<keyof typeof CARDS, number>>> = {
  siphonBolt: 3, stitchFlesh: 5, bitterroot: 3, gutterTriage: 3, boneNeedle: 3,
  candleSalve: 3, briarRemedy: 3, warmAsh: 3, mercyDraught: 3,
  mend: 2, darkRenewal: 2, ashPoultice: 2, cinderBalm: 2, clearTheWound: 2,
  restfulBreath: 2, lastStitch: 2, nightVigil: 2, restoreBreath: 2, regenerateFlesh: 2, bloodwell: 2,
};
/** Other cards Sam gave Use N by hand (Undying Hatred Use 2, 2026-12-08). */
export const EXTRA_FIGHT_USES: Readonly<Partial<Record<keyof typeof CARDS, number>>> = {
  undyingHatred: 2,
};
// Applied once at load so every reader of CARDS sees the same definition.
for (const [id, uses] of Object.entries({ ...MAGE_HEAL_FIGHT_USES, ...EXTRA_FIGHT_USES }) as [keyof typeof CARDS, number][]) {
  const def: CardDef = CARDS[id];
  Object.assign(def, { uses, keywords: [...def.keywords, 'fightUse'] });
}

// --- HELD CONSUMABLES ---
/**
 * Potions and food keep in hand (Sam, 2026-12-07): every drinkable or edible
 * Utility card prints Hold, so a heal or tonic waits for the right turn.
 * Thrown items (bombs, White Ember Flask) stay out. One list, applied at load.
 */
export const HELD_CONSUMABLE_IDS = [
  // Potions, tonics, elixirs, draughts, flasks and vials.
  'healingPotion', 'rushPotion', 'antidote', 'swiftTonic', 'bloodmossTonic', 'galeTonic',
  'bastionDraught', 'starheartElixir', 'pilgrimStep', 'tyrantsStance', 'saintsaltFlask',
  'echoVial', 'adrenalPhial', 'hoarfrostFlask', 'glasswingFlask', 'marshCounterdose',
  // Food: rations, bread, peppers, apples.
  'tombRations', 'crowbread', 'ashPepper', 'ghostPepper', 'fieldRation', 'goldenApple', 'enchantedGoldenApple',
] as const satisfies readonly (keyof typeof CARDS)[];
for (const id of HELD_CONSUMABLE_IDS) {
  const def: CardDef = CARDS[id];
  if (!def.keywords.includes('hold')) Object.assign(def, { keywords: [...def.keywords, 'hold'] });
}

// --- DERIVED DATA ---
export type CardId = keyof typeof CARDS;

export const DECKSET_EXPANSION_CARD_IDS = Object.keys(decksetExpansion.cards) as (keyof typeof decksetExpansion.cards)[];
export const decksetExpansionOwner = (id: CardId) => decksetExpansion.owners.get(id);

/** Utility releases on the current Story ruleset; never seed them into issued older runs. */
export const NEW_STORY_UTILITY_CARD_IDS: readonly CardId[] = [
  ...(Object.keys(BOMB_CARDS) as (keyof typeof BOMB_CARDS)[]),
  'bloodmossTonic', 'galeTonic', 'bastionDraught', 'starheartElixir',
];

/** New preview-era cards excluded from legacy reward tables. */
export const STORY_PREVIEW_DECKSET_CARD_IDS: readonly CardId[] = [
  'chaosBarrage', 'lesserHex', 'bloodTithe', 'funeralStar', 'lastBastion', 'whisperblade', 'cutpursesBreath', 'crimsonSever',
  'hammerWindup', 'braceTheHammer', 'faultlineTap', 'windwardCut', 'razorsReturn', 'hammerPursuit',
  'arcaneCascade', 'whiteout', 'redRefrain', 'nightshadeDance', 'adderJabs', 'shallowCuts', 'venomFeint',
  'stormPiercer', 'shiverVolley', 'improvisedShot', 'mirrorWard', 'thornMail',
  'sunspike', 'winterbindArrow', 'fulgurHarpoon', 'glacierSeal', 'winterTithe', 'stormBrand',
  'thunderBulwark', 'saintWard', 'oathOfStone', 'pilgrimStep', 'ironAdvance', 'crosswindStep',
  'lifeThread', 'crownEtching', 'wardScript', 'steadyHand', 'fieldRation', 'foldingGuard', 'curaga', 'spiritBomb',
  ...DECKSET_EXPANSION_CARD_IDS,
  'threadTheNeedle', 'hookAndFade', 'groundedBolt', 'unweave', 'clearMind', 'emberParry',
  'rimePassage', 'mendingWax', 'thunderheadArrow', 'sunderSigil', 'rampartRend',
  ...NEW_STORY_UTILITY_CARD_IDS,
  'arrowRain', 'repellingShot', 'volley',
];

/** Earliest zero-based region in which a campaign counter can be offered. */
export const CAMPAIGN_CARD_REGIONS: Readonly<Partial<Record<CardId, number>>> = {
  chaosBarrage: 5, arcaneCascade: 6, whiteout: 5, redRefrain: 6, nightshadeDance: 6,
  adderJabs: 0, shallowCuts: 0, venomFeint: 1,
  stormPiercer: 6, shiverVolley: 5, improvisedShot: 0, mirrorWard: 1, thornMail: 2,
  thawingSalve: 0, witherTheRoots: 1, wardbreaker: 2, siegeHook: 3, skyAnchor: 4,
  emberParry: 2, rimePassage: 2, mendingWax: 3, thunderheadArrow: 4, sunderSigil: 3, rampartRend: 4,
  cinderWard: 5, starLance: 1, crownOfCinders: 6, sunderingBlow: 6,
  sunspike: 6, winterbindArrow: 4, fulgurHarpoon: 7, glacierSeal: 5, winterTithe: 3, stormBrand: 6,
  thunderBulwark: 6, saintWard: 5, oathOfStone: 3, pilgrimStep: 4, ironAdvance: 5, crosswindStep: 3,
  lifeThread: 4, crownEtching: 7, wardScript: 5, steadyHand: 3, fieldRation: 6,
  foldingGuard: 0, threadTheNeedle: 0, hookAndFade: 1, groundedBolt: 2, unweave: 1, clearMind: 0,
};

/** Every card id, in catalog order. */
export const ALL_CARD_IDS = Object.keys(CARDS).filter(isCardId);

/** True when `value` names a card in the catalog (used to validate input). */
export function isCardId(value: unknown): value is CardId {
  return typeof value === 'string' && Object.hasOwn(CARDS, value);
}

/** Looks up a card definition. */
/** How many hits a card lands in one play: each damage hit, per pick. */
export const hitsPerPlay = (cardDef: CardDef): number =>
  cardDef.targets *
  cardDef.effects.reduce(
    (hits, effect) => hits + (effect.kind === 'damage' || (effect.kind === 'random' && effect.baseDamage) ? effect.hits : 0),
    0
  );

export const getCard = (id: CardId): CardDef => CARDS[id];

/** Preserve card definitions already issued in older action logs. */
export function cardForCombat(id: CardId, previousRules?: boolean, legacyCardTuning?: boolean, legacyScytheEbb?: boolean, legacyAngelHeart?: boolean, legacyWhisperblade?: boolean, legacyFollowUp?: boolean, legacyBash?: boolean, legacyThinCut?: boolean, legacyRushNightshade?: boolean, legacyVeilbreaker?: boolean, legacyRuinShelter?: boolean): CardDef {
  const definition = getCard(id);
  if (id === 'ruinShelter' && legacyRuinShelter) return { ...definition, effects: [guard(16), buff('reflect', 1)] };
  if (id === 'veilbreakerCut' && legacyVeilbreaker) {
    const { frontlineOnly: _frontlineOnly, ...legacy } = definition;
    return { ...legacy, keywords: ['charge'], effects: [hit(13), guard(5)] };
  }
  if (id === 'nightshadeDance' && !previousRules && legacyRushNightshade) {
    return { ...definition, effects: [{ kind: 'damage', amount: 1, hits: 9, target: 'all', allRandomly: true }, poison(4, 'all')] };
  }
  if (id === 'thinCut' && legacyThinCut) return { ...definition, effects: [bleed(3), guard(10)] };
  if (legacyBash) {
    if (id === 'shieldlash') return { ...definition, effects: [{ kind: 'damage', amount: 10, hits: 1, target: 'one', guardBonus: { percent: 100, max: 10 } }] };
    if (id === 'steelReprisal') return { ...definition, effects: [{ kind: 'damage', amount: 11, hits: 1, target: 'one', guardBonus: { percent: 60, max: 15 } }, guard(6)] };
    if (id === 'wardplateRetort') return { ...definition, effects: [{ kind: 'damage', amount: 7, hits: 1, target: 'all', guardBonus: { percent: 100, max: 7 } }, { kind: 'push', rows: 2, target: 'all' }] };
  }
  if (id === 'followUp' && legacyFollowUp) return { ...definition, effects: [{ kind: 'move', amount: 1 }] };
  if (id === 'whisperblade' && legacyWhisperblade) return { ...definition, repeatAfterPlay: { name: 'Return', count: 1 } };
  if (id === 'pilgrimStep' && legacyAngelHeart) return { ...definition, uses: 3, effects: [{ kind: 'heal', amount: 10, percentMaxHp: true }] };
  if (id === 'ebbAndFlow' && legacyScytheEbb) {
    return { ...definition, effects: [{ kind: 'backStep' }, { kind: 'rush', amount: 2 }, hit(12)] };
  }
  if (id === 'returnOfTheScythe' && legacyScytheEbb) {
    const { laneSplitPull: _laneSplit, ...legacy } = definition;
    return { ...legacy, keywords: [...legacy.keywords, 'charge'] };
  }
  if (id === 'chaosBarrage' && legacyCardTuning) {
    const { projectile: _projectile, ...legacy } = definition;
    return { ...legacy, type: 'magic', effects: [{ kind: 'random', amount: 3, hits: 6, baseDamage: 3 }] };
  }
  if (legacyCardTuning) {
    if (id === 'hookblade') return { ...definition, effects: [pull(1), hit(7)] };
    if (id === 'harrowstep') return { ...definition, effects: [pull(1), hit(11)] };
    if (id === 'graveDraw') return { ...definition, effects: [hit(5), pull(1)] };
    if (id === 'fangFirst') return { ...definition, effects: [hit(5), { kind: 'backStep' }] };
  }
  if (!previousRules) return definition;
  if (id === 'bloodPact') return { ...definition, effects: [energy(2)] };
  if (id === 'fieldRation') return { ...definition, effects: [energy(2), draw(1)] };
  if (id === 'nightshadeDance') return { ...definition, effects: [hitRandomly(1, 9), poison(2)] };
  if (id === 'thunderAssembly') return { ...definition, waitTurns: 1, keywords: [...definition.keywords, 'wait'], effects: [
    { kind: 'shock', amount: 1, target: 'all' },
    { kind: 'damage', amount: 6, hits: 3, target: 'random' },
  ] };
  return definition;
}

/** Total upfront health payment; both flat and percentage costs bypass Guard. */
export const cardHpPayment = (card: CardDef, maxHp: number): number =>
  (card.hpCost ?? 0) + Math.ceil(maxHp * (card.hpCostPercent ?? 0) / 100);

export const CARD_POOL_LABELS: Readonly<Record<CardPool, string>> = {
  player: 'Player Cards',
  neutral: 'Neutral Cards',
  unit: 'Unit Cards',
};

// Preserve the costs baked into action logs issued before this balance pass.
const LEGACY_REPLAY_CARD_COSTS: Partial<Record<CardId, number>> = {
  divergence: 2,
  bloodlust: 1,
  stormOfBlades: 2,
  dispel: 1,
  rimeSlash: 1,
  serratedSlash: 1,
};

export const usesFightKillDiscount = (id: CardId, legacy?: boolean): boolean => id === 'reaversGrip' && !legacy;

/** Energy required before resolving the card. Most kill discounts last only this turn. */
export const cardCost = (id: CardId, killsThisTurn: number, followUpReady = false, legacy = false, fightKills?: number): number => {
  if (legacy && LEGACY_REPLAY_CARD_COSTS[id] !== undefined) return LEGACY_REPLAY_CARD_COSTS[id]!;
  if (id === 'followUp' && followUpReady) return 0;
  const card = getCard(id);
  return Math.max(card.type === 'imbue' ? 1 : 0, card.cost - (fightKills ?? killsThisTurn) * (card.costReductionPerKill ?? 0));
};

/**
 * True while a keyword is in play: Longrange only with the three-row
 * flag on (see features.ts). An off keyword is neither printed nor
 * applied.
 */
export const isKeywordOn = (keyword: CardKeyword): boolean =>
  keyword !== 'longRange' || isLongRangeOn();

/** True when the card is printed with `keyword` (and it is in play). */
export const hasKeyword = (id: CardId, keyword: CardKeyword): boolean =>
  CARDS[id].keywords.includes(keyword) && isKeywordOn(keyword);

/**
 * True when a card can be offered: a retired card cannot, nor can an
 * Imbue card that grants a keyword not in play (Eagle Eye with the
 * three-row flag off).
 */
export const isCardInPlay = (id: CardId): boolean =>
  !getCard(id).retired && !getCard(id).questOnly &&
  CARDS[id].effects.every(
    (effect) =>
      effect.kind !== 'imbue' ||
      effect.gift.kind !== 'keyword' ||
      isKeywordOn(effect.gift.keyword)
  );

/** Card ids of one rarity that are in play, used to build reward offers. */
export const cardsOfRarity = (rarity: CardRarity): CardId[] =>
  ALL_CARD_IDS.filter((id) => CARDS[id].rarity === rarity && !getCard(id).trainingOnly && isCardInPlay(id));

/** The deck every villain starts the day with. */
export const STARTER_DECK: readonly CardId[] = [
  'backhand',
  'backhand',
  'backhand',
  'chargingBash',
  'chargingBash',
  'chainsOfGrief',
  'darkCloak',
  'darkCloak',
  'darkCloak',
  'darkCloak',
  'healingPotion',
];
