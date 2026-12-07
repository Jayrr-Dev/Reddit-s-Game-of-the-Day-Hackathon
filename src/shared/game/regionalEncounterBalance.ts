import { APPROVED_ROSTER_MOVES, isApprovedRosterId } from './approvedRoster.ts';
import { regionBalanceOf } from './regionBalance.ts';
import { getHero, type HeroId } from './heroes.ts';
import { slowGrowthStatFactor, slowOfficerStatFactor, STEADY_GROWTH } from '../constants/tierGrowth.ts';
import type { HeroMove } from './types.ts';
import { applyLaterMoves, laterProfile, LATEST_REGION_BALANCE_VERSION, type EnemyBalance, type LaterRegion } from './laterRegionBalance.ts';
import { GLACIER_MARCH_BALANCE_VERSION, GLACIER_MARCH_BOSS_MIGHT, GLACIER_MARCH_REGION, glacierMarchBaseHp, glacierMarchMoves } from './glacierMarchBalance.ts';
import { VEILED_WILDS_BALANCE_VERSION, VEILED_WILDS_BOSS_MIGHT, VEILED_WILDS_HP, VEILED_WILDS_REGION, veiledWildsMoves } from './veiledWildsBalance.ts';

export type TunedRegion = typeof GLACIER_MARCH_REGION | typeof VEILED_WILDS_REGION | LaterRegion;

/** No version in an explicit Training region means show the latest kit. */
export function tunedRegionFor(region: number | undefined, version = Infinity): TunedRegion | undefined {
  if (region === GLACIER_MARCH_REGION && version >= GLACIER_MARCH_BALANCE_VERSION) return region;
  if (region === VEILED_WILDS_REGION && version >= VEILED_WILDS_BALANCE_VERSION) return region;
  const profile = laterProfile(region);
  return profile && version >= profile.version ? region as LaterRegion : undefined;
}

export function tunedBossMight(region: TunedRegion | undefined, id: HeroId): number | undefined {
  if (region === GLACIER_MARCH_REGION) return GLACIER_MARCH_BOSS_MIGHT[id];
  if (region === VEILED_WILDS_REGION) return VEILED_WILDS_BOSS_MIGHT[id];
  return laterProfile(region)?.bossMight[id];
}

// --- APPROVED OFFICER CURVE (Conquest v144) ---
/**
 * Home-region stats for the four late approved Officers, in the same
 * hp / damage / maxDamage shape as every regional unit in laterRegionBalance.ts.
 * Fitted so each scores the locked Officer power for its act in docs/BALANCING.md
 * (Act 6 1,750, Act 7 3,636, Act 8 7,555, Act 9 15,698): above the region's
 * grunts, below its Elites. Re-fit with `npm run power -- --unit=<id>` if a kit changes.
 */
export const OFFICER_CURVE_UNITS: Readonly<Partial<Record<HeroId, EnemyBalance>>> = {
  orreryKeeperAldric: { hp: 495, damage: 7.73, maxDamage: 139 },
  sunCaptainAzhar: { hp: 1154, damage: 15.4, maxDamage: 154 },
  eclipseMarshalDaerys: { hp: 1414, damage: 17.78, maxDamage: 160 },
  judgmentEngine: { hp: 1036, damage: 34.5, maxDamage: 483 },
};

/** True when this unit fights in the region its approved kit was authored for. */
const isApprovedHome = (region: TunedRegion | undefined, id: HeroId): region is TunedRegion =>
  region !== undefined && isApprovedRosterId(id) && APPROVED_ROSTER_MOVES[id].act === region + 1;

/** The fitted Officer stats, or undefined for older runs and every other unit. */
const officerCurveOf = (region: TunedRegion | undefined, id: HeroId, officerCurve: boolean): EnemyBalance | undefined =>
  officerCurve && isApprovedHome(region, id) ? OFFICER_CURVE_UNITS[id] : undefined;

/** The approved units specify Act 1 kit numbers; tune them to their intended home region. */
const approvedScale = (region: TunedRegion | undefined, id: HeroId): number =>
  isApprovedHome(region, id) ? regionBalanceOf(region).scale : 1;

// --- SLOWER GRUNT / ELITE GROWTH (Conquest v151) ---
/** Effect amounts the slow growth shrinks: damage, sustain and affliction stacks. */
const SLOW_GROWTH_SCALED: ReadonlySet<string> = new Set(['attack', 'heal', 'guard', 'hex', 'poison', 'burn', 'frost', 'shock', 'bleed']);
/**
 * HP and damage factor in a tuned region: Grunts and Elites shrink from
 * v151 (slowGrowth), Officers (and the Officer-fitted units) from v152
 * (slowOfficers). 1 for older runs and every other tier.
 */
const growthFactorOf = (region: TunedRegion | undefined, id: HeroId, slowGrowth: boolean, slowOfficers: boolean, fitted: boolean, steady: number): number => {
  if (region === undefined) return 1;
  const tier = getHero(id).tier;
  if (fitted || tier === 'officer') return slowOfficers ? slowOfficerStatFactor(region, steady) : 1;
  return slowGrowth && (tier === 'grunt' || tier === 'elite') ? slowGrowthStatFactor(region, steady) : 1;
};

/**
 * `officerCurve` is false only for units spawned by runs issued before Conquest v144,
 * `slowGrowth` false only for runs issued before Conquest v151, `slowOfficers` before v152;
 * `steady` is the ×1.70 legacy rate for v151-v152 runs.
 */
export function tunedBaseHp(region: TunedRegion | undefined, id: HeroId, baseHp: number, officerCurve = true, slowGrowth = true, slowOfficers = true, steady = STEADY_GROWTH): number {
  const fitted = officerCurveOf(region, id, officerCurve);
  const hp = fitted ? fitted.hp : regionHp(region, id, baseHp);
  return Math.max(1, Math.round(hp * growthFactorOf(region, id, slowGrowth, slowOfficers, fitted !== undefined, steady)));
}

/** The region's HP before the growth factor. */
function regionHp(region: TunedRegion | undefined, id: HeroId, baseHp: number): number {
  const scale = approvedScale(region, id);
  if (scale !== 1) return Math.round(baseHp * scale);
  if (region === GLACIER_MARCH_REGION) return glacierMarchBaseHp(id, baseHp);
  if (region === VEILED_WILDS_REGION) return VEILED_WILDS_HP[id] ?? baseHp;
  return laterProfile(region)?.units[id]?.hp ?? baseHp;
}

export function tunedMoves(region: TunedRegion | undefined, id: HeroId, moves: readonly HeroMove[], officerCurve = true, slowGrowth = true, slowOfficers = true, steady = STEADY_GROWTH): readonly HeroMove[] {
  const factor = growthFactorOf(region, id, slowGrowth, slowOfficers, officerCurveOf(region, id, officerCurve) !== undefined, steady);
  const tuned = regionMoves(region, id, moves, officerCurve);
  if (factor === 1) return tuned;
  return tuned.map(move => ({ ...move, effects: move.effects.map(effect =>
    SLOW_GROWTH_SCALED.has(effect.kind) && 'amount' in effect && typeof effect.amount === 'number'
      ? { ...effect, amount: Math.max(1, Math.round(effect.amount * factor)) } : effect) }));
}

/** The region's move table before the growth factor. */
function regionMoves(region: TunedRegion | undefined, id: HeroId, moves: readonly HeroMove[], officerCurve: boolean): readonly HeroMove[] {
  const support = laterProfile(region)?.support ?? 1;
  const fitted = officerCurveOf(region, id, officerCurve);
  if (fitted) return applyLaterMoves({ version: LATEST_REGION_BALANCE_VERSION, support, units: { [id]: fitted }, bossMight: {} }, id, moves);
  const scale = approvedScale(region, id);
  if (scale !== 1) {
    return moves.map(move => ({ ...move, effects: move.effects.map(effect => {
      if (effect.kind === 'attack') return { ...effect, amount: Math.round(effect.amount * scale) };
      if (effect.kind === 'heal' || (effect.kind === 'guard' && effect.amount !== undefined))
        return { ...effect, amount: Math.round(effect.amount * support) };
      return effect;
    }) }));
  }
  if (region === GLACIER_MARCH_REGION) return glacierMarchMoves(id, moves);
  if (region === VEILED_WILDS_REGION) return veiledWildsMoves(id, moves);
  const profile = laterProfile(region);
  return profile ? applyLaterMoves(profile, id, moves) : moves;
}
