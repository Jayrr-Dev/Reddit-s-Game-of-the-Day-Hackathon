import { APPROVED_ROSTER_MOVES, isApprovedRosterId } from './approvedRoster.ts';
import { regionBalanceOf } from './regionBalance.ts';
import type { HeroId } from './heroes.ts';
import type { HeroMove } from './types.ts';
import { applyLaterMoves, laterProfile, type LaterRegion } from './laterRegionBalance.ts';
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
 * Extra multiplier on the region scale so each of these four lands on the
 * locked Officer power for its act (docs/BALANCING.md: Act 6 1,750, Act 7
 * 3,636, Act 8 7,555, Act 9 15,698), between the region's grunts and Elites.
 * The region scale alone left them at about grunt power or below. Applied to
 * both HP and attack, so power grows by roughly the square of the boost.
 */
export const APPROVED_OFFICER_CURVE_BOOST: Readonly<Partial<Record<HeroId, number>>> = {
  orreryKeeperAldric: 1.48,
  sunCaptainAzhar: 2.4,
  eclipseMarshalDaerys: 2.5,
  judgmentEngine: 4.64,
};

/** The approved units specify Act 1 kit numbers; tune them to their intended home region. */
function approvedScale(region: TunedRegion | undefined, id: HeroId, officerCurve: boolean): number {
  if (region === undefined || !isApprovedRosterId(id) || APPROVED_ROSTER_MOVES[id].act !== region + 1) return 1;
  const boost = officerCurve ? APPROVED_OFFICER_CURVE_BOOST[id] ?? 1 : 1;
  return regionBalanceOf(region).scale * boost;
}

/** `officerCurve` is false only for units spawned by runs issued before Conquest v144. */
export function tunedBaseHp(region: TunedRegion | undefined, id: HeroId, baseHp: number, officerCurve = true): number {
  const scale = approvedScale(region, id, officerCurve);
  if (scale !== 1) return Math.round(baseHp * scale);
  if (region === GLACIER_MARCH_REGION) return glacierMarchBaseHp(id, baseHp);
  if (region === VEILED_WILDS_REGION) return VEILED_WILDS_HP[id] ?? baseHp;
  return laterProfile(region)?.units[id]?.hp ?? baseHp;
}

export function tunedMoves(region: TunedRegion | undefined, id: HeroId, moves: readonly HeroMove[], officerCurve = true): readonly HeroMove[] {
  const scale = approvedScale(region, id, officerCurve);
  if (scale !== 1) {
    const support = laterProfile(region)?.support ?? 1;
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
