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

/** The approved units specify Act 1 kit numbers; tune them to their intended home region. */
function approvedScale(region: TunedRegion | undefined, id: HeroId): number {
  return region !== undefined && isApprovedRosterId(id) && APPROVED_ROSTER_MOVES[id].act === region + 1
    ? regionBalanceOf(region).scale : 1;
}

export function tunedBaseHp(region: TunedRegion | undefined, id: HeroId, baseHp: number): number {
  const scale = approvedScale(region, id);
  if (scale !== 1) return Math.round(baseHp * scale);
  if (region === GLACIER_MARCH_REGION) return glacierMarchBaseHp(id, baseHp);
  if (region === VEILED_WILDS_REGION) return VEILED_WILDS_HP[id] ?? baseHp;
  return laterProfile(region)?.units[id]?.hp ?? baseHp;
}

export function tunedMoves(region: TunedRegion | undefined, id: HeroId, moves: readonly HeroMove[]): readonly HeroMove[] {
  const scale = approvedScale(region, id);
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
