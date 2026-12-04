import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove } from './types.ts';

export type LaterRegion = 3 | 4 | 5 | 6 | 7 | 8;
export type LaterBalanceVersion = 68 | 69 | 70 | 71 | 72 | 73;
export const LATEST_REGION_BALANCE_VERSION = 70;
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
      constellationGuard: { hp: 863, damage: 8.37, maxDamage: 62 },
      starBlade: { hp: 424, damage: 10.17, maxDamage: 39 },
      griffonKnight: { hp: 1178, damage: 6.44, maxDamage: 62 },
      starArcher: { hp: 392, damage: 5.27, maxDamage: 39 },
      astralMage: { hp: 570, damage: 3.51, maxDamage: 39 },
      archmage: { hp: 1297, damage: 6.98, maxDamage: 62 },
      starCleric: { hp: 384, damage: 8.78, maxDamage: 39 },
      lust: { hp: 1884, damage: 5.47, maxDamage: 112 },
      lightLordMori: { hp: 995, damage: 2.87, maxDamage: 90 },
      paladin: { hp: 651, damage: 4.47, maxDamage: 43 },
      hornedSentinel: { hp: 474, damage: 5.28, maxDamage: 43 },
      grandangelCherubiel: { hp: 1505, damage: 4, maxDamage: 112 },
    },
    bossMight: {
      lust: 1,
      lightLordMori: 1,
      grandangelCherubiel: 1,
    },
    riders: {
      constellationGuard: {"Groundbreaker":[{"kind":"frost","amount":2}]},
      starBlade: {"Swing":[{"kind":"hex","amount":2}]},
      griffonKnight: {"Starfall Dive":[{"kind":"shock","amount":3}]},
      starArcher: {"Barbed Halo":[{"kind":"hex","amount":2}]},
      astralMage: {"Stasis Pulse":[{"kind":"frost","amount":2}]},
      starCleric: {"Healing Light":[{"kind":"guard","amount":7,"who":"allies"}]},
      archmage: {"Curse of Light":[{"kind":"shock","amount":3}]},
      grandangelCherubiel: {"Seraphic Volley":[{"kind":"shock","amount":3}]},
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
