import { getCard } from './cards.ts';
import { unitDisplayName } from './unitNicknames.ts';
import type { CombatHistoryRecord, CombatState, Combatant, StatusId } from './types.ts';

/** How many plays (cards, movements, enemy attacks) the history column keeps. */
const HISTORY_PLAYS = 20;
/** Events kept per play window, so a long turn of afflictions cannot grow the save without bound. */
const HISTORY_EVENTS = 60;

/**
 * Keep the latest HISTORY_PLAYS plays. Effect events (status, Hex bursts...) never count
 * toward that cap, so a turn full of them cannot push earlier card plays out.
 */
export function appendCombatHistory(history: readonly CombatHistoryRecord[] | undefined, ...entries: CombatHistoryRecord[]) {
  const kept: CombatHistoryRecord[] = [];
  let plays = 0;
  let events = 0;
  for (const entry of [...(history ?? []), ...entries].reverse()) {
    if (!('event' in entry) && ++plays > HISTORY_PLAYS) break;
    // Oldest events are dropped first; plays keep their place.
    if ('event' in entry && ++events > HISTORY_EVENTS) continue;
    kept.push(entry);
  }
  return kept.reverse();
}

// --- CARD DAMAGE CREDIT ---
/** Damage a resolution dealt to heroes: Guard broken plus damage past it (overkill included, like the hit numbers). */
export function damageDealtToHeroes(before: CombatState, after: CombatState): number {
  return before.heroes.reduce((total, unit) => {
    const now = after.heroes.find(hero => hero.uid === unit.uid) ?? after.fallen.find(hero => hero.uid === unit.uid);
    return now ? total + Math.max(0, now.damageTaken - unit.damageTaken) + Math.max(0, unit.guard - now.guard) : total;
  }, 0);
}

/** Add damage to the card play that `isPlay` picks out; a play already pushed out of history is skipped. */
export function creditCardDamage(state: CombatState, isPlay: (entry: CombatHistoryRecord) => boolean, damage: number): CombatState {
  const history = state.playHistory;
  const index = history?.findLastIndex(isPlay) ?? -1;
  const entry = history?.[index];
  if (!history || !entry || !('cardId' in entry)) return state;
  // Only attacks read "Damage 0" on a miss; Guard, draw and status cards stay clean.
  if (!damage && !getCard(entry.cardId).effects.some(effect => effect.kind === 'damage')) return state;
  const credited = { ...entry, damage: (entry.damage ?? 0) + damage };
  return { ...state, playHistory: history.with(index, credited) };
}

/** Current-round total, excluding damage taken while Immortal was off. */
export function trainingTurnDamage(state: CombatState): number {
  const log = state.trainingDamage;
  return (log?.recordedDamage ?? 0) + (log?.startDamageTaken === undefined
    ? 0 : Math.max(0, state.player.damageTaken - log.startDamageTaken));
}

export function closeTrainingDamageRound(state: CombatState): CombatState['trainingDamage'] {
  const log = state.trainingDamage;
  if (!log) return undefined;
  const tracked = log.startDamageTaken !== undefined || log.recordedDamage !== undefined;
  return {
    completed: tracked ? [...log.completed, { turn: state.turn, damage: trainingTurnDamage(state) }] : log.completed,
    startDamageTaken: state.player.trainingImmortal ? state.player.damageTaken : undefined,
  };
}

export function recordEffects(before: CombatState, after: CombatState): CombatState {
  const entries: CombatHistoryRecord[] = [];
  const compare = (subject: string, old: Combatant, now?: Combatant) => {
    const turn = before.turn;
    const dodges = (now?.dodgedHits ?? 0) - (old.dodgedHits ?? 0);
    if (dodges > 0) entries.push({
      event: 'dodge', turn, subject, detail: dodges === 1 ? 'Dodged' : 'Dodged ×' + dodges,
    });
    const hexDamage = (now?.hexDamageTaken ?? 0) - (old.hexDamageTaken ?? 0);
    if (hexDamage > 0) entries.push({ event: 'hexDamage', turn, subject, status: 'hex', damage: hexDamage, detail: 'Hex dealt ' + hexDamage + ' damage' });
    if (!now || now.hp <= 0) {
      if (old.hp > 0) entries.push({ event: 'death', turn, subject, detail: 'Defeated' });
      return;
    }
    if (now.hp > old.hp) entries.push({ event: 'heal', turn, subject, detail: 'Healed ' + (now.hp - old.hp) + ' health' });
    if (now.guard > old.guard) entries.push({ event: 'guard', turn, subject, detail: 'Gained ' + (now.guard - old.guard) + ' Guard' });
    for (const status of Object.keys(now.statuses) as StatusId[]) {
      const gain = now.statuses[status] - old.statuses[status];
      if (gain > 0) entries.push({ event: 'status', turn, subject, status, detail: status[0]!.toUpperCase() + status.slice(1) + ' +' + gain + ' (' + now.statuses[status] + ' total)' });
    }
  };
  compare('Villain', before.player, after.player);
  for (const unit of before.heroes) compare(unitDisplayName(unit), unit,
    after.heroes.find(hero => hero.uid === unit.uid) ?? after.fallen.find(hero => hero.uid === unit.uid));
  for (const unit of after.heroes) if (!before.heroes.some(hero => hero.uid === unit.uid))
    entries.push({ event: 'arrival', turn: before.turn, subject: unitDisplayName(unit), detail: 'Joined the battle' });
  return entries.length ? { ...after, playHistory: appendCombatHistory(after.playHistory, ...entries) } : after;
}

// --- HISTORY THUMBNAILS ---
/** What the history column shows: card plays, movements and enemy attacks, never per-effect events. */
export type HistoryThumbnail = Exclude<CombatHistoryRecord, { event: string }>;

/** True for a card play whose card lays Hex, so later Hex bursts can be credited to it. */
const laysHex = (entry: HistoryThumbnail): boolean =>
  'cardId' in entry && getCard(entry.cardId).effects.some(effect => effect.kind === 'hex');

/**
 * One thumbnail per play. Effect events (status, guard, deaths, dodges...) are dropped.
 * Hex damage on an enemy inside a card's own play is already in that card's total;
 * a burst later (on the enemy turn) is added to the latest card that lays Hex.
 */
export function historyThumbnails(entries: readonly CombatHistoryRecord[]): HistoryThumbnail[] {
  const rows: HistoryThumbnail[] = [];
  for (const entry of entries) {
    if (!('event' in entry)) { rows.push(entry); continue; }
    if (entry.event !== 'hexDamage' || entry.subject === 'Villain') continue;
    const last = rows.at(-1);
    if (!last || 'cardId' in last) continue;
    const curse = rows.findLastIndex(laysHex);
    const owner = rows[curse];
    if (owner && 'cardId' in owner) rows[curse] = { ...owner, damage: (owner.damage ?? 0) + entry.damage };
  }
  return rows;
}
