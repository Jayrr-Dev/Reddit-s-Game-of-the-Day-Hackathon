import { CAPACITY_UPGRADES, type CapacityUpgrade, type CapacityUpgradeId } from './capacityUpgrades.ts';
import { WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import { stopSeed } from './kingdom.ts';
import { nextInt } from './rng.ts';
import { shrineVisit } from './shrineBlessing.ts';
import type { RunState } from './run.ts';

const QUEST_COPY = {
  'wayfarer-cache': ['A Place to Rest', 'The innkeeper has kept a chest empty for the traveler who never came back. “A burden need not outlive its bearer.”'],
  'hollow-lockbox': ['The Empty Compartment', 'The keeper turns a small key. Everything else in the room is gathering dust.'],
  'vault-of-embers': ['The Last Hearth', 'The embers stir. Beneath them, a lock waits for someone the fire cannot keep.'],
  'wayfarer-pack': ['A Pilgrim’s Load', 'A pilgrim leaves a pack at the door. “I have carried it far enough.”'],
  'hollow-satchel': ['The Long Road', 'The keeper hands you a patched satchel. Every patch is a place that no longer exists.'],
  'endless-knapsack': ['More Than It Holds', 'A traveling mendicant sets down a bag that lands as softly as an empty one. Its seams do not touch.'],
  'pilgrim-sling': ['A Knot for the Road', 'A cord hangs from a nail. “Tie it tight. The road remembers what falls from it.”'],
  'veil-satchel': ['Across the Veil', 'A keeper retrieves a bag from behind a screen. For a moment, your shadow reaches for it first.'],
  'hellbound-reliquary': ['What the Fire Leaves', 'A reliquary sits where the candles refuse to burn. The keeper leaves the room before you touch it.'],
} as const satisfies Record<CapacityUpgradeId, readonly [string, string]>;

const trackOrder = { stash: 0, backpack: 1, carry: 2 } as const;
export const CAPACITY_QUESTS = CAPACITY_UPGRADES.map(item => ({
  item, requires: (item.tier - 1) * 3 + trackOrder[item.upgrade],
  title: QUEST_COPY[item.id][0], line: QUEST_COPY[item.id][1],
})).sort((a, b) => a.requires - b.requires);

/** Shrines and chapels are one encounter type; ordinary Curios are excluded. */
export const capacityOfferChance = (place: 'inn' | 'chapel', unfinished: number) =>
  Math.max(5, Math.floor((place === 'inn' ? 50 : 85) * Math.pow(.65, unfinished)));

/** Resolve turn-ins first; only offering a new quest is affected by open quests. */
export function capacityQuestVisit(run: RunState) {
  if ((run.conquestVersion ?? 0) < WORLD_CAPACITY_CONQUEST_VERSION || !run.area || !run.startingCapacity) return;
  const { phase, area } = run;
  const inn = phase.kind === 'rest-site' && phase.style === 'inn' && !phase.outcome;
  const chapel = shrineVisit(run) !== undefined && run.shrineExplored === shrineVisit(run);
  if (!inn && !chapel) return;
  const room = (phase.kind === 'rest-site' ? phase.resume?.visited : phase.kind === 'area-camp' ? phase.visited : undefined)?.at(-1) ?? area.restRoom ?? 'main';
  const visit = [run.stop, area.site.name, area.battle, phase.kind, room].join(':');
  if (run.capacityQuestVisits?.includes(visit)) return;
  const place = inn ? 'inn' as const : 'chapel' as const;
  const open = CAPACITY_QUESTS.filter(quest => run.capacityQuestStarted?.[quest.item.id] !== undefined &&
    quest.item.tier > capacityTierInRun(run, quest.item.upgrade));
  const ready = open.find(quest => run.goldVictories.length > (run.capacityQuestStarted?.[quest.item.id] ?? Infinity));
  if (ready) return { ...ready, visit, place, stage: 'turnIn' as const };
  const quest = CAPACITY_QUESTS.find(quest => quest.requires <= run.stats.regionsConquered &&
    quest.item.tier === capacityTierInRun(run, quest.item.upgrade) + 1 && run.capacityQuestStarted?.[quest.item.id] === undefined);
  const unfinished = open.length + (run.startingCapacity.externalActive ?? 0) +
    Number(run.envyQuest?.acceptedWith !== undefined && !run.envyQuest.completed) +
    Number(run.redTrail?.acceptedAt !== undefined && !run.redTrail.key);
  if (!quest || nextInt(stopSeed(run.dailyKey, 'capacity-quest:' + run.attempt + ':' + visit, run.stop), 100)[0] >= capacityOfferChance(place, unfinished)) return;
  return { ...quest, visit, place, stage: 'offer' as const };
}

export function capacityTierInRun(run: Pick<RunState, 'startingCapacity' | 'capacityQuestClaims'>, kind: CapacityUpgrade['upgrade']) {
  return CAPACITY_UPGRADES.reduce((best, item) => item.upgrade === kind && run.capacityQuestClaims?.includes(item.id)
    ? Math.max(best, item.tier) : best, run.startingCapacity?.[kind] ?? 0);
}

/** A declined quest can appear at another inn or chapel, never twice on the same visit. */
export function resolveCapacityQuest(run: RunState, take: boolean): RunState {
  const quest = capacityQuestVisit(run);
  if (!quest) return run;
  const next = { ...run, capacityQuestVisits: [...(run.capacityQuestVisits ?? []), quest.visit] };
  if (!take) return next;
  if (quest.stage === 'offer') return { ...next,
    capacityQuestStarted: { ...run.capacityQuestStarted, [quest.item.id]: run.goldVictories.length } };
  return { ...next, capacityQuestClaims: [...(run.capacityQuestClaims ?? []), quest.item.id] };
}

/** Stable per-account receipts make the reward permanently one-time after replay. */
export const capacityQuestDrops = (run: Pick<RunState, 'capacityQuestClaims'>) =>
  (run.capacityQuestClaims ?? []).map(item => ({ id: 'capacity:' + item, item }));
