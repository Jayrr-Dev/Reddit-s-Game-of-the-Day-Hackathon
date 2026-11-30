import { addGuard, heal, loseHp, missShot } from './combatant.ts';
import { MIKHAEL_SKY_CHARGE } from './heroes.ts';
import type { CardType, CombatState, HeroMove, HeroUnit } from './types.ts';

export const TAXIARCH_STRIDE = 'Stride of the Taxiarch';
export const TAXIARCH_STORM = 'The Sky Ignites';
export const TAXIARCH_SLING = "Heaven's Sling";
export const TAXIARCH_RECAST = 'Recast the Halo';
export const TAXIARCH_STUN = 'Starfall Stun';
export const TAXIARCH_SPEAR = 'Spear of the Last Seal';

const RINGS = 3;
const EXPOSED_TURNS = 2;
const WINGS_TURNS = 2;
const RENEWAL_GUARD = 20;
const PHYSICAL_CRACK = 30;
const MAGIC_CRACK = 60;
const LIGHT_HEAL_FRACTION = 0.04;

export type Taxiarch = {
  rings: number;
  exposed: number;
  wings: number;
  evadedTurn?: number;
  landingCol?: number;
  rubbleCol?: number;
  stun?: true;
  star?: { row: number; readyTurn: number };
  scorched?: { row: number; endsOnTurn: number };
};

/** Campaign-only phase state. */
export const newTaxiarch = (): Taxiarch => ({ rings: RINGS, exposed: 0, wings: 0 });

/** Magic is damped while the halo stands, amplified throughout exposure. */
export const taxiarchMagicFactor = (unit: HeroUnit, type: CardType): number =>
  type !== 'magic' || !unit.taxiarch ? 1 : unit.taxiarch.rings > 0 ? 0.5 : 1.5;

/** A ring grants Aegis only after the cracking hit has resolved. */
export function crackHalo(unit: HeroUnit): HeroUnit {
  const halo = unit.taxiarch;
  if (!halo || halo.rings <= 0) return unit;
  const rings = halo.rings - 1;
  return {
    ...addGuard(unit, Math.round(RENEWAL_GUARD * unit.might)),
    taxiarch: { ...halo, rings, exposed: rings === 0 ? EXPOSED_TURNS : 0 },
  };
}

/** Ring thresholds use attack size before the halo's resistance or guard. */
export function taxiarchCardHit(before: HeroUnit, after: HeroUnit, type: CardType, raw: number): HeroUnit {
  const landed = before.guard > after.guard || before.damageTaken < after.damageTaken;
  const threshold = type === 'magic' ? MAGIC_CRACK : type === 'melee' || type === 'range' ? PHYSICAL_CRACK : Infinity;
  return landed && raw >= threshold ? crackHalo(after) : after;
}

/** Hex and Malaise cannot be newly applied while the halo holds. */
export const haloWardsCurses = (unit: HeroUnit): boolean => (unit.taxiarch?.rings ?? 0) > 0;

/** The Wings evade all hits from the first non-ignoring card each turn. */
export function evadeTaxiarchWings(unit: HeroUnit, turn: number): HeroUnit | undefined {
  const halo = unit.taxiarch;
  if (!halo || halo.wings <= 0 || unit.statuses.pin > 0 || halo.evadedTurn === turn) return undefined;
  return { ...missShot(unit), taxiarch: { ...halo, evadedTurn: turn } };
}

export const strideOfTaxiarch = (unit: HeroUnit): number => {
  const rubble = unit.taxiarch?.rubbleCol;
  if (rubble !== undefined) return rubble > 1 ? 0 : rubble === 0 ? 2 : unit.col === 0 ? 2 : 0;
  return unit.col < 1 ? 2 : 0;
};

const attack = (amount: number, hits = 1): Extract<HeroMove['effects'][number], { kind: 'attack' }> =>
  ({ kind: 'attack', amount, hits, type: 'magic', longshot: true });

const STORM: HeroMove = {
  name: TAXIARCH_STORM, element: 'lightning',
  effects: [{ kind: 'soar' }, { ...attack(6, 12), perHit: [{ status: 'shock', amount: 1 }] }],
};
const TRINITY: HeroMove = {
  name: MIKHAEL_SKY_CHARGE, element: 'lightning', effects: [attack(40), attack(40), attack(90)],
};
const STRIDE: HeroMove = {
  name: TAXIARCH_STRIDE, effects: [attack(44), { kind: 'knockBack', lines: 1 }],
};
const SLING: HeroMove = { name: TAXIARCH_SLING, element: 'fire', effects: [] };
export const FALLING_STAR: HeroMove = {
  name: 'Falling Star', element: 'fire', effects: [{ ...attack(90), perHit: [{ status: 'burn', amount: 7 }] }],
};
const RECAST: HeroMove = { name: TAXIARCH_RECAST, effects: [] };
const STUN: HeroMove = { name: TAXIARCH_STUN, effects: [] };

/** Keep the live spear and Rapture assets in the campaign-only rotation. */
export function taxiarchMoves(live: readonly HeroMove[], raptureName: string): readonly HeroMove[] {
  return [
    STRIDE, STORM, TRINITY, SLING, STRIDE,
    ...live.filter(move => move.name === TAXIARCH_SPEAR || move.name === raptureName),
  ];
}

/** Stun and the one-turn kneel take precedence over all scheduled attacks. */
export function taxiarchInterrupt(unit: HeroUnit): HeroMove | undefined {
  const halo = unit.taxiarch;
  if (halo?.stun) return STUN;
  if (halo?.rings === 0 && halo.exposed === 0) return RECAST;
  return undefined;
}

/** Lines measure how far the player has backed away from their starting front line. */
export const taxiarchPlayerLine = (state: CombatState): number => state.taxiarchLine ?? Math.max(0, Math.min(2, -(state.travelRows ?? 0)));

/** Blessing heals only while one or more rings remain. */
export function taxiarchBlessing(unit: HeroUnit): HeroUnit {
  return haloWardsCurses(unit) ? heal(unit, Math.round(unit.maxHp * LIGHT_HEAL_FRACTION)) : unit;
}

/** Apply movement, terrain and halo bookkeeping after the usual engine attack. */
export function settleTaxiarch(unit: HeroUnit, name: string | undefined, turn: number, playerLine: number): HeroUnit {
  const halo = unit.taxiarch;
  if (!halo) return unit;
  if (name === TAXIARCH_RECAST) return { ...unit, taxiarch: { ...halo, rings: RINGS, exposed: 0 } };
  const { scorched, ...remaining } = halo;
  const base = {
    ...remaining,
    ...(scorched && turn < scorched.endsOnTurn && { scorched }),
    exposed: Math.max(0, halo.exposed - 1),
    wings: unit.statuses.pin > 0 ? 0 : Math.max(0, halo.wings - 1),
  };
  if (name === TAXIARCH_STUN) {
    const { stun: _stun, ...rest } = base;
    return { ...unit, taxiarch: rest };
  }
  if (name === TAXIARCH_STORM) return { ...unit, col: 1, taxiarch: { ...base, landingCol: 1 } };
  if (name === MIKHAEL_SKY_CHARGE) {
    const { landingCol, ...settled } = base;
    const crashes = landingCol !== undefined && halo.rubbleCol === landingCol;
    const { rubbleCol: _used, ...spent } = settled;
    const landed = { ...unit, col: landingCol ?? 1, taxiarch: { ...(crashes ? spent : settled), wings: WINGS_TURNS } };
    if (!crashes) return landed;
    const hurt = crackHalo(loseHp(landed, Math.round(100 * unit.might)));
    return hurt.taxiarch ? { ...hurt, taxiarch: { ...hurt.taxiarch, stun: true } } : hurt;
  }
  if (name === TAXIARCH_STRIDE && !unit.statuses.pin) return { ...unit, col: strideOfTaxiarch(unit), taxiarch: base };
  if (name === TAXIARCH_SLING) return { ...unit, taxiarch: { ...base, star: { row: playerLine, readyTurn: turn + 1 } } };
  return { ...unit, taxiarch: base };
}
