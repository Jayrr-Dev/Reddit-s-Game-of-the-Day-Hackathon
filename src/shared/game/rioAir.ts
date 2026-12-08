import { isDailyKey } from '../utils/dailyKey.ts';
import { RIO_FRONTLINE_OPENING_CONQUEST_VERSION } from './rioOpening.ts';
import type { HeroMove, HeroUnit } from './types.ts';

export const RIO_WATCHTOWER_CONQUEST_VERSION = 191;
export const RIO_MIDLINE_PHASE_CONQUEST_VERSION = 193;
export const RIO_MIDLINE_PHASE_ENDLESS_VERSION = 55;
export const RIO_MIDLINE_GUARD = 40;
export const RIO_WATCHTOWER_ENDLESS_VERSION = 53;
export const RIO_AIR_CONQUEST_VERSION = 181;
export const RIO_AIR_ENDLESS_VERSION = 47;
export const RIO_LINGERING_LIGHTNING_CONQUEST_VERSION = 189;
export const RIO_LINGERING_LIGHTNING_ENDLESS_VERSION = 51;
export const RIO_ALOFT_LIGHTNING_ENDLESS_VERSION = 48;
const RIO_AIR_DAILY_START = '2026-12-09';

export type RioHalfRotation = 'skies' | 'dive' | 'ground' | 'takeoff' | 'cast';
export const RIO_TWIN_SKIES = 'Twin Skies';
export const RIO_TWIN_LIGHTNING = 'Twin Lightning';
export const RIO_LIGHTNING_TURNS = 2;
export const RIO_LIGHTNING_LINGER_TURNS = 3;
export const RIO_LIGHTNING_SHOCK = 4;
export type RioAirSide = 'left' | 'right';
export type RioAirCue = { kind: 'skies-open' | 'lightning-reposition' | 'lightning-open' } | { kind: 'charge' | 'bolt'; side: RioAirSide };

export const rioTwinSkies: HeroMove = {
  name: RIO_TWIN_SKIES,
  isSignature: true,
  effects: [{ kind: 'attack', type: 'melee', amount: 22, hits: 2 }],
};
export const rioTwinLightning: HeroMove = { name: RIO_TWIN_LIGHTNING, isSignature: true, effects: [{ kind: 'rioTwinLightning' }] };

/** One action at half health: fly to Midline, raise Guard, then open the pair. */
export const rioMidlineLightning: HeroMove = {
  ...rioTwinLightning,
  effects: [{ kind: 'soar', airRow: 'back' }, { kind: 'guard', amount: RIO_MIDLINE_GUARD, who: 'self' }, ...rioTwinLightning.effects],
};

/** Later casts wait for the old seals to expire and never renew the phase-opening Guard. */
export const rioMidlineRecast: HeroMove = { ...rioTwinLightning, effects: [{ kind: 'soar', airRow: 'back' }, ...rioTwinLightning.effects] };

export const hasRioMidlinePhase = (run: { dailyKey: string; rankedDaily?: unknown; conquestVersion?: number | undefined; currentEndlessRioMidlinePhase?: true | undefined }): boolean =>
  (run.currentEndlessRioMidlinePhase === true || (run.conquestVersion ?? 0) >= RIO_MIDLINE_PHASE_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));

export const hasRioAirKit = (run: { dailyKey: string; rankedDaily?: unknown; conquestVersion?: number | undefined; currentEndlessRioAir?: true | undefined }): boolean =>
  run.rankedDaily
    ? isDailyKey(run.dailyKey) && run.dailyKey >= RIO_AIR_DAILY_START
    : run.currentEndlessRioAir === true || (run.conquestVersion ?? 0) >= RIO_AIR_CONQUEST_VERSION;

export const hasRioAloftLightning = (run: Parameters<typeof hasRioAirKit>[0] & { currentEndlessRioAloftLightning?: true | undefined }): boolean =>
  hasRioAirKit(run) && (run.currentEndlessRioAloftLightning === true || (run.conquestVersion ?? 0) >= RIO_FRONTLINE_OPENING_CONQUEST_VERSION);

export const hasLingeringRioLightning = (run: Parameters<typeof hasRioAirKit>[0] & { currentEndlessRioLingeringLightning?: true | undefined }): boolean =>
  hasRioAirKit(run) && (run.currentEndlessRioLingeringLightning === true || (run.conquestVersion ?? 0) >= RIO_LINGERING_LIGHTNING_CONQUEST_VERSION);

export const hasRioWatchtowerKit = (run: Parameters<typeof hasRioAirKit>[0] & { currentEndlessRioWatchtowerKit?: true | undefined }): boolean =>
  (run.currentEndlessRioWatchtowerKit === true || (run.conquestVersion ?? 0) >= RIO_WATCHTOWER_CONQUEST_VERSION) &&
  (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));

/** Current Watchtower kit. Preserve six-hit replay outcomes for older saves. */
export const rioWatchtowerMoves = (unit: HeroUnit, moves: readonly HeroMove[]): readonly HeroMove[] =>
  !unit.rioWatchtowerKit || unit.heroId !== 'grandGriffon' ? moves : moves.map(move => move.name !== 'Crossed Talon' ? move : ({
    ...move, effects: move.effects.map(effect => effect.kind === 'attack' ? { ...effect, hits: 4 } : effect),
  }));

export const RIO_SEAL_SIDES = ['left', 'right'] as const;
const RIO_SEAL_UID_START = 1_000_000;
export const rioSealUid = (ownerUid: number, side: RioAirSide): number => RIO_SEAL_UID_START + 2 * ownerUid + Number(side === 'right');
export const isRioSealUid = (uid: number): boolean => uid >= RIO_SEAL_UID_START;

/** Once cast, modern circles remain active for the next three enemy turns, even after landing. */
export const rioLightningIsActive = (unit: HeroUnit): boolean =>
  (unit.rioTwinLightning?.turns ?? 0) > 0 && (unit.rioLingeringLightning === true || !unit.rioAloftLightning || unit.statuses.aloft > 0);

export const rioIntactSeals = (unit: HeroUnit): readonly RioAirSide[] =>
  rioLightningIsActive(unit) && unit.hp > 0 ? RIO_SEAL_SIDES.filter(side => !unit.rioTwinLightning?.broken?.includes(side)) : [];
export const rioLightningCanFire = (unit: HeroUnit): boolean => rioIntactSeals(unit).length > 0;

/** Virtual aim targets: seals are never members of the enemy formation or turn queue. */
export const rioSealTargets = (heroes: readonly HeroUnit[]): HeroUnit[] =>
  heroes.flatMap(unit => unit.rioWatchtowerKit ? rioIntactSeals(unit).map(side => ({
    ...unit, uid: rioSealUid(unit.uid, side), row: 'horizon' as const, hp: 1, maxHp: 1, guard: 0, nickname: RIO_TWIN_LIGHTNING,
  })) : []);

export const rioLightningAfterTurn = (unit: HeroUnit, turn: number): HeroUnit['rioTwinLightning'] => {
  const circles = unit.rioTwinLightning;
  return !circles || circles.castTurn >= turn ? circles : circles.turns <= 1 ? undefined : { ...circles, turns: circles.turns - 1 };
};
