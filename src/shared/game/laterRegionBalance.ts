import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove } from './types.ts';

export type LaterRegion = 3 | 4 | 5 | 6 | 7 | 8;
export type LaterBalanceVersion = 68 | 69 | 70 | 71 | 72 | 73;
export const LATEST_REGION_BALANCE_VERSION = 73;
/** Frost users had `damage` trimmed when enemy Frost doubled (2026-12-05), so power stays on the locked curve. */
export type EnemyBalance = {
  hp: number;
  /** Authored direct-attack factor, before this encounter's might. */
  damage: number;
  /** Whole-move damage ceiling, before might; zero-damage scripted moves stay scripted. */
  maxDamage: number;
};
export type LaterProfile = {
  version: LaterBalanceVersion;
  support: number;
  units: Readonly<Partial<Record<HeroId, EnemyBalance>>>;
  bossMight: Readonly<Partial<Record<HeroId, number>>>;
  riders?: Readonly<Partial<Record<HeroId, Readonly<Record<string, readonly HeroEffect[]>>>>>;
};

export const LATER_REGIONS: Partial<Record<LaterRegion, LaterProfile>> = {
  3: { // Threefold Reach
    version: 68,
    support: 1.35,
    units: {
      battleNun: { hp: 149, damage: 4.45, maxDamage: 23 },
      templar: { hp: 269, damage: 3.83, maxDamage: 34 },
      penitentBlade: { hp: 155, damage: 5.18, maxDamage: 23 },
      reliquarySister: { hp: 77, damage: 3.45, maxDamage: 23 },
      inquisitor: { hp: 227, damage: 3.09, maxDamage: 34 },
      sevenEyedOracle: { hp: 360, damage: 5.88, maxDamage: 34 },
      choirNun: { hp: 112, damage: 5.82, maxDamage: 23 },
      priest: { hp: 124, damage: 4.08, maxDamage: 23 },
      sunPriest: { hp: 118, damage: 3.97, maxDamage: 23 },
      sunMage: { hp: 92, damage: 2.43, maxDamage: 23 },
      holyDragon: { hp: 397, damage: 1.03, maxDamage: 90 },
      abbess: { hp: 356, damage: 3.23, maxDamage: 70 },
      twinAxeKnight: { hp: 386, damage: 1.79, maxDamage: 70 },
      cervielSword: { hp: 510, damage: 1.68, maxDamage: 90 },
    },
    bossMight: {
      holyDragon: 1,
      abbess: 1,
      twinAxeKnight: 1,
      cervielSword: 1,
    },
    riders: {
      battleNun: {"Shield Bash":[{"kind":"dispel","amount":1}]},
      templar: {"Consecrate":[{"kind":"guard","amount":3,"who":"allies"}]},
      penitentBlade: {"Penance":[{"kind":"bleed","amount":1}]},
      reliquarySister: {"Aimed Shot":[{"kind":"weaken","amount":1}]},
      inquisitor: {"Judgment Blade":[{"kind":"hex","amount":1}]},
      sevenEyedOracle: {"Foreseen Wound":[{"kind":"hex","amount":2}]},
      choirNun: {"Rousing Ballad":[{"kind":"guard","amount":4,"who":"allies"}]},
      abbess: {"Holy Fire":[{"kind":"dispel","amount":1}]},
      cervielSword: {"Rending Oath":[{"kind":"bleed","amount":1}],"Sixfold Judgment":[{"kind":"dispel","amount":1}]},
    },
  },
  4: { // Dominion Escarpment
    version: 69,
    support: 1.6,
    units: {
      dwarfShieldbearer: { hp: 180, damage: 6.08, maxDamage: 30 },
      dwarfMiner: { hp: 232, damage: 6.28, maxDamage: 30 },
      tunnelCutter: { hp: 311, damage: 5.06, maxDamage: 30 },
      dwarfCrossbow: { hp: 180, damage: 4.5, maxDamage: 30 },
      dwarfMusketeer: { hp: 249, damage: 4.05, maxDamage: 30 },
      dwarfCannon: { hp: 397, damage: 3.24, maxDamage: 48 },
      runesmith: { hp: 445, damage: 6.37, maxDamage: 48 },
      runePriest: { hp: 248, damage: 6.37, maxDamage: 30 },
      gluttony: { hp: 1171, damage: 3.55, maxDamage: 100 },
      dwarfKing: { hp: 378, damage: 3.28, maxDamage: 80 },
      mageBorneAstra: { hp: 680, damage: 2.65, maxDamage: 80 },
      zadkielOfDominations: { hp: 1073, damage: 2.86, maxDamage: 100 },
    },
    bossMight: {
      gluttony: 1,
      dwarfKing: 1,
      mageBorneAstra: 1,
      zadkielOfDominations: 1,
    },
    riders: {
      dwarfCannon: {"Grapeshot":[{"kind":"bleed","amount":2}]},
      dwarfMusketeer: {"Reload":[{"kind":"guard","amount":4,"who":"self"}]},
      dwarfMiner: {"Swing":[{"kind":"pin","amount":1}]},
      dwarfShieldbearer: {"Brace":[{"kind":"guard","amount":5,"who":"allies"}]},
      runesmith: {"Scalding Rune":[{"kind":"burn","amount":2}]},
      runePriest: {"Chisel Stave":[{"kind":"dispel","amount":1}]},
      dwarfKing: {"Gatebreaker":[{"kind":"knockBack","lines":1}]},
      zadkielOfDominations: {"Final Edict":[{"kind":"weaken","amount":1}]},
    },
  },
  5: { // Astral Highlands
    version: 70,
    support: 1.8,
    units: {
      constellationGuard: { hp: 863, damage: 6.43, maxDamage: 62 },
      starBlade: { hp: 424, damage: 10.17, maxDamage: 39 },
      griffonKnight: { hp: 1178, damage: 6.44, maxDamage: 62 },
      starArcher: { hp: 392, damage: 4.33, maxDamage: 39 },
      astralMage: { hp: 570, damage: 2.33, maxDamage: 39 },
      archmage: { hp: 1297, damage: 6.98, maxDamage: 62 },
      starCleric: { hp: 384, damage: 8.78, maxDamage: 39 },
      lust: { hp: 1884, damage: 5.47, maxDamage: 112 },
      lightLordMori: { hp: 995, damage: 2.87, maxDamage: 90 },
      paladin: { hp: 651, damage: 4.47, maxDamage: 43 },
      hornedSentinel: { hp: 474, damage: 4.5, maxDamage: 43 },
      grandangelCherubiel: { hp: 1505, damage: 4, maxDamage: 112 },
    },
    bossMight: {
      lust: 1,
      lightLordMori: 1,
      grandangelCherubiel: 1,
    },
    riders: {
      constellationGuard: {"Groundbreaker":[{"kind":"frost","amount":4}]},
      starBlade: {"Swing":[{"kind":"hex","amount":2}]},
      griffonKnight: {"Starfall Dive":[{"kind":"shock","amount":3}]},
      starArcher: {"Barbed Halo":[{"kind":"hex","amount":2}]},
      astralMage: {"Stasis Pulse":[{"kind":"frost","amount":4}]},
      starCleric: {"Healing Light":[{"kind":"guard","amount":7,"who":"allies"}]},
      archmage: {"Curse of Light":[{"kind":"shock","amount":3}]},
      grandangelCherubiel: {"Seraphic Volley":[{"kind":"shock","amount":3}]},
    },
  },
  6: { // Dawnfire Basin
    version: 71,
    support: 2,
    units: {
      royalGuard: { hp: 1755, damage: 11.25, maxDamage: 75 },
      duneSpearman: { hp: 888, damage: 12.96, maxDamage: 48 },
      desertBlade: { hp: 1057, damage: 8.1, maxDamage: 48 },
      sandStriderRider: { hp: 3089, damage: 9.2, maxDamage: 75 },
      sandArcher: { hp: 485, damage: 10.8, maxDamage: 48 },
      princesMarksman: { hp: 760, damage: 8.1, maxDamage: 48 },
      sunMage: { hp: 738, damage: 10.8, maxDamage: 48 },
      sunPriest: { hp: 885, damage: 16.12, maxDamage: 48 },
      templar: { hp: 2654, damage: 7.79, maxDamage: 75 },
      inquisitor: { hp: 2047, damage: 8.44, maxDamage: 75 },
      pride: { hp: 2951, damage: 7.46, maxDamage: 125 },
      heroOfTheSouth: { hp: 1194, damage: 6.75, maxDamage: 100 },
      desertPrince: { hp: 1516, damage: 5, maxDamage: 100 },
      archangelUriel: { hp: 2281, damage: 2.08, maxDamage: 125 },
    },
    bossMight: {
      pride: 1,
      heroOfTheSouth: 1,
      desertPrince: 1,
      archangelUriel: 1,
    },
    riders: {
      royalGuard: {"Gate Slam":[{"kind":"burn","amount":2}]},
      duneSpearman: {"Hook the Hem":[{"kind":"bleed","amount":3}]},
      desertBlade: {"Dune Cut":[{"kind":"bleed","amount":3}]},
      sandStriderRider: {"Staff Strike":[{"kind":"bleed","amount":3}]},
      sandArcher: {"Ember Arrows":[{"kind":"burn","amount":3}]},
      princesMarksman: {"Barbed Halo":[{"kind":"bleed","amount":2}]},
      sunMage: {"Ash Needle":[{"kind":"burn","amount":3}]},
      sunPriest: {"Smite":[{"kind":"burn","amount":2}]},
      archangelUriel: {"Wingfire":[{"kind":"burn","amount":3}]},
    },
  },
  7: { // Twin Eclipse Range
    version: 72,
    support: 2.1,
    units: {
      moonKnight: { hp: 3790, damage: 15.19, maxDamage: 90 },
      sunKnight: { hp: 5399, damage: 10.13, maxDamage: 90 },
      drakeSquire: { hp: 1832, damage: 15.93, maxDamage: 59 },
      wyvernRider: { hp: 7532, damage: 9.35, maxDamage: 90 },
      drakeArcher: { hp: 1258, damage: 7.97, maxDamage: 59 },
      eclipseMage: { hp: 5399, damage: 13.5, maxDamage: 90 },
      dragonTamer: { hp: 2005, damage: 24.7, maxDamage: 59 },
      fulgurDragonknight: { hp: 3360, damage: 6.98, maxDamage: 140 },
      dragonRiderCaptain: { hp: 2456, damage: 5.97, maxDamage: 115 },
      archangelZeruel: { hp: 2429, damage: 1.42, maxDamage: 115 },
      lightLordMori: { hp: 3516, damage: 7.61, maxDamage: 140 },
      wingedLancer: { hp: 2688, damage: 11.96, maxDamage: 62 },
      wingedArcher: { hp: 968, damage: 9, maxDamage: 41 },
    },
    bossMight: {
      fulgurDragonknight: 1,
      dragonRiderCaptain: 1,
      archangelZeruel: 1,
      lightLordMori: 1,
    },
    riders: {
      moonKnight: {"Groundbreaker":[{"kind":"hex","amount":3}]},
      sunKnight: {"Judgment":[{"kind":"shock","amount":3}]},
      drakeSquire: {"Roost Hook":[{"kind":"shock","amount":2}]},
      wyvernRider: {"Thunder Dive":[{"kind":"shock","amount":3}]},
      drakeArcher: {"Aimed Shot":[{"kind":"shock","amount":3}]},
      eclipseMage: {"Arcane Bolts":[{"kind":"hex","amount":2}]},
      dragonTamer: {"Rousing Ballad":[{"kind":"guard","amount":8,"who":"allies"}]},
      dragonRiderCaptain: {"Dragonfall":[{"kind":"shock","amount":4}]},
      lightLordMori: {"Pale Radiance":[{"kind":"hex","amount":3}]},
      fulgurDragonknight: {"Forked Lightning":[{"kind":"shock","amount":3}]},
    },
  },
  8: { // World Summit
    version: 73,
    support: 2.25,
    units: {
      hornedSentinel: { hp: 8491, damage: 13.77, maxDamage: 102 },
      wingedLancer: { hp: 11443, damage: 11.48, maxDamage: 102 },
      angelAssassin: { hp: 5395, damage: 11.64, maxDamage: 69 },
      wingedArcher: { hp: 3643, damage: 11.6, maxDamage: 69 },
      angelMage: { hp: 4804, damage: 5.25, maxDamage: 69 },
      apollyonSeraph: { hp: 4214, damage: 10.41, maxDamage: 108 },
      angelArcher: { hp: 3623, damage: 15.53, maxDamage: 69 },
      previousLordOfWrath: { hp: 6803, damage: 10.46, maxDamage: 155 },
      grandangelSariel: { hp: 4489, damage: 5.63, maxDamage: 125 },
      grandangelApollyon: { hp: 3496, damage: 4.69, maxDamage: 125 },
      archangelMikhael: { hp: 4349, damage: 1, maxDamage: 135 },
      // Seven Seals trial: each Sin is one wave at Act 9 Officer power (15,698).
      greed: { hp: 3330, damage: 8.49, maxDamage: 108 },
      sloth: { hp: 8073, damage: 6.67, maxDamage: 108 },
      envy: { hp: 4777, damage: 9.81, maxDamage: 108 },
      pride: { hp: 5898, damage: 10.59, maxDamage: 108 },
      gluttony: { hp: 4079, damage: 9.44, maxDamage: 108 },
      lust: { hp: 4046, damage: 10.63, maxDamage: 108 },
    },
    bossMight: {
      previousLordOfWrath: 1,
      grandangelSariel: 1,
      grandangelApollyon: 1,
      archangelMikhael: 1.146,
    },
    riders: {
      hornedSentinel: {"Groundbreaker":[{"kind":"dispel","amount":1}]},
      wingedLancer: {"Conducting Thrust":[{"kind":"shock","amount":4}]},
      angelAssassin: {"Silent Strike":[{"kind":"disrupt","amount":2}]},
      wingedArcher: {"Piercing Light":[{"kind":"frost","amount":6}]},
      angelMage: {"Stasis Pulse":[{"kind":"frost","amount":6}]},
      apollyonSeraph: {"The Last Trumpet":[{"kind":"disrupt","amount":2}]},
      angelArcher: {"Healing Light":[{"kind":"guard","amount":10,"who":"allies"}]},
      grandangelSariel: {"Written Sentence":[{"kind":"dispel","amount":1}]},
      grandangelApollyon: {"The Last Trumpet":[{"kind":"disrupt","amount":2}]},
    },
  },
};

export function isLaterBalanceVersion(version: unknown): version is LaterBalanceVersion {
  return Object.values(LATER_REGIONS).some(profile => profile?.version === version);
}

export const laterProfile = (region: number | undefined): LaterProfile | undefined =>
  region === undefined ? undefined : LATER_REGIONS[region as LaterRegion];

export function applyLaterMoves(profile: LaterProfile, id: HeroId, moves: readonly HeroMove[]): readonly HeroMove[] {
  const unit = profile.units[id];
  if (!unit) return moves;
  return moves.map(move => {
    const total = move.effects.reduce((sum, effect) =>
      effect.kind === 'attack' ? sum + effect.amount * effect.hits : sum, 0);
    const factor = total > 0 ? Math.min(unit.damage, unit.maxDamage / total) : 1;
    const effects = move.effects.map((effect): HeroEffect => {
      if (effect.kind === 'attack' && effect.amount > 0)
        return { ...effect, amount: Math.max(1, Math.floor(effect.amount * factor + 1e-6)) };
      if (effect.kind === 'guard' && effect.amount !== undefined)
        return { kind: 'guard', who: effect.who, amount: Math.round(effect.amount * profile.support) };
      if (effect.kind === 'heal') return { ...effect, amount: Math.round(effect.amount * profile.support) };
      return effect;
    });
    return { ...move, effects: [...effects, ...(profile.riders?.[id]?.[move.name] ?? [])] };
  });
}
