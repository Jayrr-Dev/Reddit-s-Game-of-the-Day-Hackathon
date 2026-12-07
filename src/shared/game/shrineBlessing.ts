import { STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import { stopSeed } from './kingdom.ts';
import { pickOne } from './rng.ts';
import type { RunState } from './run.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';
import { grantStoryCurioModifier, type StoryCurioModifierStat } from './storyCurioTimedModifiers.ts';

export const SHRINE_EXPLORE_FLAVOR = 'Follow the candlelight into the side aisles.';
export const SHRINE_DAMAGE_BONUS = 25;
export const SHRINE_BLESSED_FIGHTS = 2;

/** Village Shrines and chapel-like Curios share the same choice screen. */
export function shrineVisit(run: RunState): string | undefined {
  const { area, phase } = run;
  if ((run.conquestVersion ?? 0) < WORLD_CAPACITY_CONQUEST_VERSION || !area || phase.kind !== 'area-camp' || !phase.event) return;
  if (phase.event.secret || phase.event.cardOffer || phase.event.fixedCard || phase.event.greed) return;
  if (!/\b(shrine|chapel|cathedral|monastery)\b/i.test([phase.event.title, area.site.name, area.site.map].join(' '))) return;
  return [run.stop, area.site.name, area.battle, 'shrine', phase.visited?.at(-1) ?? phase.explored].join(':');
}

export function shrineChoiceVisit(run: RunState) {
  const visit = shrineVisit(run);
  return visit && !run.shrineVisits?.includes(visit) ? visit : undefined;
}

/** Blessing skips exploration and refreshes the duration rather than stacking damage. */
export function resolveShrine(run: RunState, choice: 'explore' | 'bless'): RunState {
  const visit = shrineChoiceVisit(run);
  if (!visit || run.phase.kind !== 'area-camp') return run;
  const next = { ...run, shrineVisits: [...(run.shrineVisits ?? []), visit] };
  if (choice === 'explore') return { ...next, shrineExplored: visit };
  const { event: _event, ...camp } = run.phase;
  return { ...next, shrineBlessedFights: SHRINE_BLESSED_FIGHTS, phase: camp };
}

// --- PAID SHRINE OFFERINGS ---
// WHY: Sam (2026-12-07) asked for stronger blessings bought with run Gold, in four kinds
// (Damage, Healing, Guard, Randomly) and three price tiers, lasting the next 3 battles.
// They ride on the Story Curio timed-modifier ledger, so combat already reads them.

/** Battles a paid blessing lasts. */
export const SHRINE_OFFERING_FIGHTS = 3;

/** The stats a paid blessing can raise. 'Randomly' rolls one of these. */
export type ShrineOfferingStat = Extract<StoryCurioModifierStat, 'outgoingDamage' | 'healingReceived' | 'guardGained'>;

/** One kind of paid blessing as the shrine names it. */
export type ShrineOfferingBlessing = {
  readonly id: ShrineOfferingBlessingId;
  readonly name: string;
  /** Plain stat word shown in rules text, e.g. "Damage". */
  readonly kind: 'Damage' | 'Healing' | 'Guard' | 'Randomly';
  /** Undefined for the 'Randomly' blessing, which rolls its stat on purchase. */
  readonly stat?: ShrineOfferingStat;
};
export type ShrineOfferingBlessingId = 'wrath' | 'mercy' | 'ward' | 'whim';

/** One gold price tier. */
export type ShrineOfferingTier = { readonly id: ShrineOfferingTierId; readonly name: string; readonly gold: number; readonly percent: number };
export type ShrineOfferingTierId = 'tithe' | 'donation' | 'offering';

export const SHRINE_OFFERING_BLESSINGS: readonly ShrineOfferingBlessing[] = [
  { id: 'wrath', name: "Lamp's Wrath", kind: 'Damage', stat: 'outgoingDamage' },
  { id: 'mercy', name: "Font's Mercy", kind: 'Healing', stat: 'healingReceived' },
  { id: 'ward', name: "Vigil's Ward", kind: 'Guard', stat: 'guardGained' },
  { id: 'whim', name: "Censer's Whim", kind: 'Randomly' },
];

/** Cheapest first (Sam's prices). */
export const SHRINE_OFFERING_TIERS: readonly ShrineOfferingTier[] = [
  { id: 'tithe', name: 'Tithe', gold: 50, percent: 25 },
  { id: 'donation', name: 'Donation', gold: 100, percent: 50 },
  { id: 'offering', name: 'Offering', gold: 200, percent: 100 },
];

/** Plain stat word per stat, for receipts and the HUD. */
export const SHRINE_OFFERING_STAT_WORD: Readonly<Record<ShrineOfferingStat, 'Damage' | 'Healing' | 'Guard'>> = {
  outgoingDamage: 'Damage', healingReceived: 'Healing', guardGained: 'Guard',
};

/** Stats the 'Randomly' blessing can land on, in roll order. */
const WHIM_STATS: readonly ShrineOfferingStat[] = ['outgoingDamage', 'healingReceived', 'guardGained'];

export const shrineOfferingBlessing = (id: unknown) => SHRINE_OFFERING_BLESSINGS.find(blessing => blessing.id === id);
export const shrineOfferingTier = (id: unknown) => SHRINE_OFFERING_TIERS.find(tier => tier.id === id);

/** Ledger source id: one paid blessing per shrine visit, so a replayed action never grants twice. */
export const shrineOfferingSource = (visit: string) => 'shrine-offering:' + visit;

/** Paid blessings need the timed-modifier ledger, which older runs do not have. */
export const shrineOfferingsOpen = (run: RunState) => (run.conquestVersion ?? 0) >= STORY_CURIO_TIMED_MODIFIERS_CONQUEST_VERSION;

/**
 * Buys a paid blessing at an unused shrine. Pure and replayable: gold is passed in
 * (it lives in run.ts), the 'Randomly' stat comes from the run's reward seed.
 * Spends gold and marks the visit used in the same step, so it applies once.
 */
export function resolveShrineOffering(run: RunState, blessingId: ShrineOfferingBlessingId, tierId: ShrineOfferingTierId, gold: number): RunState {
  const visit = shrineChoiceVisit(run);
  const blessing = shrineOfferingBlessing(blessingId);
  const tier = shrineOfferingTier(tierId);
  if (!visit || !blessing || !tier || run.phase.kind !== 'area-camp' || !shrineOfferingsOpen(run) || gold < tier.gold) return run;
  const stat = blessing.stat ?? pickOne(stopSeed(rewardSeedKey(run), 'shrine-whim:' + visit, run.stop), WHIM_STATS)[0];
  const modifiers = grantStoryCurioModifier(run.storyCurioModifiers, shrineOfferingSource(visit), stat, tier.percent, { kind: 'fights', count: SHRINE_OFFERING_FIGHTS });
  if (modifiers === run.storyCurioModifiers) return run;
  const { event: _event, ...camp } = run.phase;
  return { ...run, shrineVisits: [...(run.shrineVisits ?? []), visit], storyCurioModifiers: modifiers,
    sinCurioSpent: (run.sinCurioSpent ?? 0) + tier.gold, phase: camp };
}

/** Paid shrine blessings still running, with battles left, for the HUD and receipt. */
export function activeShrineOfferings(run: RunState) {
  const ledger = run.storyCurioModifiers;
  if (!ledger) return [];
  return ledger.active.flatMap(modifier => {
    if (!modifier.sourceId.startsWith('shrine-offering:') || !('percent' in modifier) || modifier.expiresAtCompletedFights === null) return [];
    const fights = modifier.expiresAtCompletedFights - ledger.completedFights;
    const word = SHRINE_OFFERING_STAT_WORD[modifier.stat as ShrineOfferingStat];
    return fights > 0 && word ? [{ sourceId: modifier.sourceId, word, percent: modifier.percent, fights }] : [];
  });
}
