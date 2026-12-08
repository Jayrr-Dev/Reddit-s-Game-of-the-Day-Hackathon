import { isDailyKey } from '../utils/dailyKey.ts';
import { TYRELL_ID } from './tyrell.ts';
import type { HeroEffect, HeroMove, HeroUnit } from './types.ts';
export const ARTUS_SUPPORT_CONQUEST_VERSION = 195;
export const ARTUS_SUPPORT_ENDLESS_VERSION = 57;
export const ARTUS_MIDLINE_CONQUEST_VERSION = 197;
export const ARTUS_MIDLINE_ENDLESS_VERSION = 59;
export const hasArtusMidline = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessArtusMidline?: true }): boolean =>
  (run.currentEndlessArtusMidline === true || (run.conquestVersion ?? 0) >= ARTUS_MIDLINE_CONQUEST_VERSION) &&
    (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
export const ARTUS_EARLY_LEO_CONQUEST_VERSION = 198;
export const ARTUS_EARLY_LEO_ENDLESS_VERSION = 60;
export const hasArtusEarlyLeo = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessArtusEarlyLeo?: true }): boolean =>
  (run.currentEndlessArtusEarlyLeo === true || (run.conquestVersion ?? 0) >= ARTUS_EARLY_LEO_CONQUEST_VERSION) &&
    (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
export const ARTUS_LEO_WARDS_CONQUEST_VERSION = 199;
export const ARTUS_LEO_WARDS_ENDLESS_VERSION = 61;
export const hasArtusLeoWards = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessArtusLeoWards?: true }): boolean =>
  (run.currentEndlessArtusLeoWards === true || (run.conquestVersion ?? 0) >= ARTUS_LEO_WARDS_CONQUEST_VERSION) &&
    (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
export const ARTUS_HP_FACTOR = .8;
export const ARTUS_RECOVERY_TURNS = 5;
export const hasArtusSupport = (run: { dailyKey: string; conquestVersion?: number | undefined; rankedDaily?: unknown; currentEndlessArtusSupport?: true }): boolean =>
  (run.currentEndlessArtusSupport === true || (run.conquestVersion ?? 0) >= ARTUS_SUPPORT_CONQUEST_VERSION) &&
    (!run.rankedDaily || (isDailyKey(run.dailyKey) && run.dailyKey >= '2026-12-09'));
type ArtusOrder = Extract<HeroEffect, { kind: 'artusOrder' }>['buff'];
const guard = (maxHpFraction: number): HeroEffect => ({ kind: 'guard', who: 'self', maxHpFraction });
const brace = (amount: number): HeroEffect => ({ kind: 'brace', amount });
const order = (buff: ArtusOrder, amount: number): HeroEffect => ({ kind: 'artusOrder', buff, amount });
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
export const ARTUS_DEFEND = move('Royal Aegis', guard(.12), brace(2));
export const ARTUS_CALL = move("Call the King's Hand", { kind: 'summon', heroId: TYRELL_ID, count: 1, onceAt: { row: 'front', col: 1 } }, guard(.12), brace(2));
export const ARTUS_RECOVERY = move('Royal Recovery', guard(.1), brace(1), { kind: 'artusRecovery' });
export const ARTUS_ORDERS = [
  move('Rally', guard(.1), brace(1), order('might', 1)),
  move('Royal Protection', guard(.1), brace(1), order('invincible', 2)),
  move('Rally', guard(.1), brace(1), order('might', 2)),
  ARTUS_RECOVERY,
  move('Advance', guard(.1), brace(1), order('move', 1)),
  move('Relieve', guard(.1), brace(1), order('cleanse', 1), order('guard', 10)),
  move('Rally', guard(.1), brace(1), order('might', 3)),
] as const;
export const ARTUS_TAKEOVER = move('Rage Charge', { kind: 'artusTakeover' }, guard(.2), brace(3), { kind: 'armor', amount: 5, cap: true });
export const ARTUS_EXECUTION_WINDUP = move('Execution Windup', guard(.12), brace(2));
export const ARTUS_EXECUTION = move("King's Execution", { kind: 'attack', type: 'melee', amount: 0, hits: 1, artusExecution: true });
export const artusExecutionDamage = (unit: HeroUnit): number => Math.round((unit.maxHp - unit.hp) * .5);
export const ARTUS_CLOSE = move('Royal Advance', { kind: 'advanceSelf', lines: 1 }, guard(.14), brace(2), { kind: 'armor', amount: 5, cap: true });
export const ARTUS_CALL_PRIEST = move('Call High Priest Leo', { kind: 'summon', heroId: 'priest', count: 1, onceAt: { row: 'horizon', col: 1 }, artusPriest: true }, guard(.14), brace(2));
export const ARTUS_PRIEST_NAME = 'High Priest Leo';
const aid = (aid: Extract<HeroEffect, {kind: 'artusPriestAid'}>['aid'], amount: number): HeroEffect => ({ kind: 'artusPriestAid', aid, amount });
const LEO_BARRIER = move('Godly Barrier', aid('selfInvincible', 3));
const LEGACY_LEO_BARRIER = move('Sanctuary', aid('invincible', 1), aid('selfInvincible', 2));
const LEO_BIND = move('Sanctified Bind', { kind: 'pin', amount: 2 });
const LEGACY_LEO_BIND = move('Sanctified Bind', { kind: 'pin', amount: 1 });
const ARTUS_PRIEST_MOVES = [
  move('Royal Benediction', aid('heal', 4), aid('cleanse', 1)),
  LEO_BARRIER,
  move('Absolution', aid('cleanse', 1), aid('guard', 7)),
  move('Word of Frailty', { kind: 'weaken', amount: 1 }),
  move('Silencing Prayer', { kind: 'disrupt', amount: 1 }),
  LEO_BIND,
] as const;
const LEO_WARD_ROTATION = [
  ARTUS_PRIEST_MOVES[0], LEO_BARRIER,
  move('Mirror Benediction', aid('reflect', 1)),
  move('Crown of Briars', aid('thorns', 3)),
  ARTUS_PRIEST_MOVES[2], LEO_BIND, ARTUS_PRIEST_MOVES[3], ARTUS_PRIEST_MOVES[4],
] as const;
export function artusPriestMoveOf(priest: HeroUnit, king: HeroUnit): { move: HeroMove; index: number } {
  const index = priest.moveIndex;
  const rotation = king.artusLeoWards ? LEO_WARD_ROTATION : ARTUS_PRIEST_MOVES;
  const move = rotation[index % rotation.length]!;
  if (king.artusEarlyLeo) {
    // Refill just before the last layer breaks, then resume the interrupted rotation.
    if (priest.statuses.invincible === 1 && move !== LEO_BARRIER)
      return { move: LEO_BARRIER, index: index - 1 };
    return { move, index };
  }
  return { move: move === LEO_BIND ? LEGACY_LEO_BIND : move === LEO_BARRIER ? LEGACY_LEO_BARRIER : move, index };
}
export const ARTUS_BACK_STEP = move('Royal Back Step', { kind: 'retreatSelf', lines: 1, fullDistance: true }, guard(.12), brace(2));
export const ARTUS_RETURN_CHARGE = move('Royal Charge', { kind: 'advanceSelf', lines: 1 }, guard(.12), brace(2));
export const ARTUS_SOLO_DEFEND = move('Royal Bastion', guard(.14), brace(2), { kind: 'armor', amount: 5, cap: true });
export const tyrellOf = (king: HeroUnit, heroes: readonly HeroUnit[]): HeroUnit | undefined =>
  heroes.find(unit => unit.heroId === TYRELL_ID && unit.summonerUid === king.uid && unit.hp > 0 && !unit.inReserve);
export const leoKingOf = (priest: HeroUnit, heroes: readonly HeroUnit[]): HeroUnit | undefined =>
  heroes.find(unit => unit.uid === priest.summonerUid && unit.artusSupport && unit.hp > 0);
export const artusRecoveryHeal = (unit: HeroUnit): number => Math.max(1, Math.round(unit.maxHp * .05));
