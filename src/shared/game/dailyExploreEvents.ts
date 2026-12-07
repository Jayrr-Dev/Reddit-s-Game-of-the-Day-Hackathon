// ===================================================================
// DAILY EXPLORE EVENTS
// Explore at a Daily Run Respite rolls a rising (pity) chance to find a
// Story event from any biome. Only events whose every choice still means
// something mid-onslaught are used: heals, HP costs, a card, or a stat
// boost. Gold gains are dropped (the Daily Run has no Gold). Region or
// fight-limited boosts last the rest of the Daily run, like Borrowed Powers.
// ===================================================================
import type { CardId } from './cards.ts';
import type { BorrowedStat } from './borrowedPowers.ts';
import { NO_RARITY_MISSES, nextRarityMisses, risingRarityOdds, rollRatedEvent, type RarityMisses } from './eventRarity.ts';
import { nextFloat, type RngState } from './rng.ts';
import { STORY_CURIOS, type StoryCurio, type StoryCurioChoice } from './storyCurios.ts';
import { storyCurioStatText, type StoryCurioModifierStat } from './storyCurioTimedModifiers.ts';
import { EXPLORE_EVENTS_POOL_CONQUEST_VERSION, EXPLORE_EVENT_BASE_PERCENT, EXPLORE_EVENT_STEP_PERCENT } from '../constants/dailyExploreEvents.ts';

// --- TYPES ---
export type DailyEventEffect = { kind: 'heal'; percent: number } | { kind: 'healFull' } | { kind: 'card'; card: CardId }
  | { kind: 'stats'; stats: readonly BorrowedStat[]; percent: number } | { kind: 'none' };
/** One Story choice as the Daily Run plays it. `index` is its slot in the Story event. */
export type DailyEventChoice = { index: number; label: string; detail: string; outcome: string; effect: DailyEventEffect; hpCostPercent?: number };
/** Explores in a row without an event, rarity misses, and events already found this run. */
export type DailyExploreOdds = { misses: number; rarity: RarityMisses; seen: readonly string[] };
export const NO_EXPLORE_MISSES: DailyExploreOdds = { misses: 0, rarity: NO_RARITY_MISSES, seen: [] };

// --- STAT MAPPING ---
/** Story boosts that have a Daily (Borrowed Power) stat. Anything else keeps the event out of the pool. */
const DAILY_STATS: Partial<Record<StoryCurioModifierStat, readonly BorrowedStat[]>> = {
  outgoingDamage: ['meleePercent', 'magicPercent', 'rangePercent'],
  meleeDamage: ['meleePercent'], magicDamage: ['magicPercent'], rangedDamage: ['rangePercent'],
  afflictionDamage: ['afflictionDamagePercent'], bleedDamage: ['bleedDamagePercent'],
  accuracy: ['accuracyPercent'], guardGained: ['shieldPercent'], healingReceived: ['healingPercent'],
};

// --- CHOICE TRANSLATION ---
/** Choice extras that need Story systems (curses, receipts, wagers, gear); a choice with any of them can't be played. */
const hasStoryOnlyRule = (choice: StoryCurioChoice) => !!(choice.destroyCopies || choice.curseFamily || choice.pellaReceipt ||
  choice.ivenBottle || choice.equipmentStake || choice.randomWorldCurse || choice.hideWithoutCurse || choice.hideIfNoWorldItemRoom ||
  choice.cost?.kind === 'gold');

/** The Daily effect of a Story choice, or undefined when it has no Daily meaning. */
function dailyEffect(effect: StoryCurioChoice['effect']): DailyEventEffect | undefined {
  if (effect.kind === 'heal') return { kind: 'heal', percent: effect.amount };
  if (effect.kind === 'healFull' || effect.kind === 'none') return { kind: effect.kind };
  if (effect.kind === 'card') return { kind: 'card', card: effect.card };
  if (effect.kind !== 'timedModifier') return undefined;
  const stats = DAILY_STATS[effect.stat];
  return stats && { kind: 'stats', stats, percent: effect.percent };
}

/** Plain words for what a Daily choice does. */
function dailyDetail(choice: StoryCurioChoice, effect: DailyEventEffect): string {
  const cost = choice.cost?.kind === 'hp' ? 'Lose ' + choice.cost.amount + '% of max HP. ' : '';
  const gain = effect.kind === 'heal' ? 'Recover ' + effect.percent + '% of max HP.'
    : effect.kind === 'healFull' ? 'Recover all HP.'
    : effect.kind === 'card' ? choice.detail
    : effect.kind === 'stats' && choice.effect.kind === 'timedModifier' ? storyCurioStatText(choice.effect.stat, choice.effect.percent) + ' for this run.'
    : choice.detail;
  return cost + gain;
}

/** Daily choices of an event, or undefined when any non-Gold choice can't be played in the Daily Run. */
export function dailyEventChoices(event: StoryCurio): readonly DailyEventChoice[] | undefined {
  const choices: DailyEventChoice[] = [];
  for (const [index, choice] of event.choices.entries()) {
    if (choice.effect.kind === 'gold') continue;
    const effect = hasStoryOnlyRule(choice) ? undefined : dailyEffect(choice.effect);
    if (!effect) return undefined;
    choices.push({ index, label: choice.label, detail: dailyDetail(choice, effect), outcome: choice.outcome, effect,
      ...(choice.cost?.kind === 'hp' && { hpCostPercent: choice.cost.amount }) });
  }
  return choices.some(choice => choice.effect.kind !== 'none') ? choices : undefined;
}

// --- POOL ---
/** Story events that are tied to quests, Sins, chains or a map approach stay on the Story map. */
const isStandalone = (event: StoryCurio) => !event.sin && !event.triggered && !event.requiresPellaReceipt && !event.approach &&
  event.minimumRegionBossWins === undefined && (event.since ?? 0) <= EXPLORE_EVENTS_POOL_CONQUEST_VERSION;

let pool: readonly StoryCurio[] | undefined;
/** Every biome's playable events plus Global ones. Built on first use: storyCurios.ts sits in an import cycle with run.ts. */
export function dailyExploreEventPool(): readonly StoryCurio[] {
  pool ??= STORY_CURIOS.filter(event => isStandalone(event) && dailyEventChoices(event));
  return pool;
}

// --- ROLL ---
/** Find chance in percent after a run of Explores without an event. */
export const exploreEventChance = (misses: number) => Math.min(100, EXPLORE_EVENT_BASE_PERCENT + EXPLORE_EVENT_STEP_PERCENT * misses);

/** Roll whether Explore finds an event, then its rarity on the Curio rising-rarity table. Unseen events come first. */
export function rollDailyExploreEvent(seed: RngState, odds: DailyExploreOdds = NO_EXPLORE_MISSES): { event?: StoryCurio; odds: DailyExploreOdds } {
  const [findRoll, tierSeed] = nextFloat(seed);
  if (findRoll * 100 >= exploreEventChance(odds.misses)) return { odds: { ...odds, misses: odds.misses + 1 } };
  const [tierRoll, eventSeed] = nextFloat(tierSeed);
  const [eventRoll] = nextFloat(eventSeed);
  const { event } = rollRatedEvent(dailyExploreEventPool(), tierRoll, eventRoll,
    candidate => !odds.seen.includes(candidate.id), risingRarityOdds(odds.rarity));
  if (!event) return { odds: { ...odds, misses: odds.misses + 1 } };
  return { event, odds: { misses: 0, rarity: nextRarityMisses(odds.rarity, event.rarity), seen: [...odds.seen, event.id] } };
}
