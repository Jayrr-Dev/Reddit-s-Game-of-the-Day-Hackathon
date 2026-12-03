import { CAPACITY_UPGRADES, type CapacityUpgrade, type CapacityUpgradeId } from './capacityUpgrades.ts';
import { CAPACITY_GOALS_CONQUEST_VERSION, INN_DRINK_CONQUEST_VERSION, RUN_GEAR_QUEST_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import { equipmentItem } from './equipmentCatalog.ts';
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

export const CAPACITY_QUEST_HOSTS = {
  stash: { name: 'Wick Underwing', region: 'Veiled Wilds', art: 'quest-moth',
    greeting: '“Nothing you burn is ever really gone. Sometimes it leaves a little room behind.”' },
  backpack: { name: 'Grint Rivetjaw', region: 'Dominion Escarpment', art: 'quest-dwarf',
    greeting: '“Good buckles outlive their owners. If you find one still attached, bring the whole thing.”' },
  carry: { name: 'Archivist Ione', region: 'Astral Highlands', art: 'quest-archive',
    greeting: '“Don’t mind the portraits. They stare until you give them something to remember.”' },
} as const;
const trackOrder = { stash: 0, backpack: 1, carry: 2 } as const;
export const CAPACITY_QUESTS = CAPACITY_UPGRADES.map(item => ({
  item, requires: (item.tier - 1) * 3 + trackOrder[item.upgrade],
  title: QUEST_COPY[item.id][0], line: QUEST_COPY[item.id][1], host: CAPACITY_QUEST_HOSTS[item.upgrade],
})).sort((a, b) => a.requires - b.requires);

const CAPACITY_TARGETS = { stash: [10, 15, 20], backpack: [3, 5, 8], carry: [16, 40, 70] } as const;

const RUN_GEAR_GOALS = [
  { count: 5, text: 'Obtain 5 new pieces of equipment in a single run.', rarities: undefined },
  { count: 2, text: 'Obtain 2 Epic or higher pieces of equipment in a single run.', rarities: ['Epic', 'Legendary'] },
  { count: 3, text: 'Obtain 3 Legendary pieces of equipment in a single run.', rarities: ['Legendary'] },
] as const;
const runGearQuest = (run: RunState) => (run.conquestVersion ?? 0) >= RUN_GEAR_QUEST_CONQUEST_VERSION;

/** Count distinct pieces actually acquired this run and matching the tier's rarity. */
export function backpackRunProgress(run: Pick<RunState, 'capacityGearFound'>, tier: CapacityUpgrade['tier']) {
  const { rarities, count } = RUN_GEAR_GOALS[tier - 1]!;
  const found = [...new Set(run.capacityGearFound ?? [])].filter(id => {
    const gear = equipmentItem(id);
    return gear?.implemented && (!rarities || rarities.some(rarity => rarity === gear.rarity));
  }).length;
  return { found, count };
}

const ILLUSION_EXTRA = [8, 10, 12] as const;
const ILLUSION_MAX_QUEST_TARGET = 90;

/** Use the accepted count, never the continually changing current count. */
export function illusionQuestTarget(tier: CapacityUpgrade['tier'], acceptedWith = 0): number {
  return Math.min(ILLUSION_MAX_QUEST_TARGET, Math.max(CAPACITY_TARGETS.carry[tier - 1]!, acceptedWith + ILLUSION_EXTRA[tier - 1]!));
}

/** Describe the objective, not the hidden eligibility conditions. */
export function capacityQuestObjective(item: CapacityUpgrade, legacy = false, unlocked = 0, newGearRules = true): string {
  if (legacy) return 'Win a battle, then return to an inn or chapel.';
  const target = CAPACITY_TARGETS[item.upgrade][item.tier - 1]!;
  if (item.upgrade === 'backpack' && newGearRules) return RUN_GEAR_GOALS[item.tier - 1]!.text;
  if (item.upgrade === 'backpack') return 'Find ' + target + ' pieces of equipment, then return.';
  if (item.upgrade === 'stash') return 'Destroy ' + target + ' cards in one run.';
  return 'Unlock ' + illusionQuestTarget(item.tier, unlocked) + ' total enemies in the Illusion Room, then return.';
}

/** Progress is computed from verified run actions and the issued account snapshot. */
export function capacityQuestMetric(run: RunState, upgrade: CapacityUpgrade['upgrade']): number {
  if ((run.conquestVersion ?? 0) < CAPACITY_GOALS_CONQUEST_VERSION) return run.goldVictories.length;
  if (upgrade === 'backpack') return run.capacityGearFound?.length ?? 0;
  if (upgrade === 'stash') return run.capacityCardsDestroyed ?? 0;
  return new Set([...(run.startingCapacity?.trainingUnits ?? []), ...(run.capacitySeenUnits ?? [])]).size;
}

function questReady(run: RunState, item: CapacityUpgrade): boolean {
  const legacy = (run.conquestVersion ?? 0) < CAPACITY_GOALS_CONQUEST_VERSION;
  const acceptedWith = run.capacityQuestStarted?.[item.id];
  if (acceptedWith === undefined) return false;
  const progress = capacityQuestMetric(run, item.upgrade);
  if (legacy) return progress > acceptedWith;
  if (item.upgrade === 'backpack' && runGearQuest(run)) {
    const { found, count } = backpackRunProgress(run, item.tier);
    return found >= count;
  }
  if (item.upgrade === 'carry') return progress >= illusionQuestTarget(item.tier, acceptedWith);
  const baseline = item.upgrade === 'stash' ? 0 : acceptedWith;
  return progress - baseline >= CAPACITY_TARGETS[item.upgrade][item.tier - 1]!;
}

/** Shrines and chapels are one encounter type; ordinary Curios are excluded. */
export const capacityOfferChance = (place: 'inn' | 'drink' | 'chapel', unfinished: number) =>
  Math.max(place === 'drink' ? 8 : 5, Math.floor((place === 'inn' ? 50 : place === 'drink' ? 75 : 85) * Math.pow(.65, unfinished)));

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
  const legacy = (run.conquestVersion ?? 0) < CAPACITY_GOALS_CONQUEST_VERSION;
  const ready = open.find(quest => questReady(run, quest.item));
  if (ready) return { ...ready, visit, place, stage: 'turnIn' as const };
  const approach = phase.kind === 'rest-site' ? phase.questApproach : undefined;
  if (inn && (run.conquestVersion ?? 0) >= INN_DRINK_CONQUEST_VERSION && !approach) return;
  const quest = CAPACITY_QUESTS.find(quest => quest.requires <= run.stats.regionsConquered &&
    quest.item.tier === capacityTierInRun(run, quest.item.upgrade) + 1 && run.capacityQuestStarted?.[quest.item.id] === undefined);
  const unfinished = open.length + (run.startingCapacity.externalActive ?? 0) +
    Number(run.envyQuest?.acceptedWith !== undefined && !run.envyQuest.completed) +
    Number(run.redTrail?.acceptedAt !== undefined && !run.redTrail.key);
  if (!quest || nextInt(stopSeed(run.dailyKey, 'capacity-quest:' + run.attempt + ':' + visit, run.stop), 100)[0] >= capacityOfferChance(approach === 'drink' ? 'drink' : place, unfinished)) return;
  return { ...quest, visit, place, objective: capacityQuestObjective(quest.item, legacy, capacityQuestMetric(run, quest.item.upgrade), runGearQuest(run)), stage: 'offer' as const };
}

export function capacityTierInRun(run: Pick<RunState, 'startingCapacity' | 'capacityQuestClaims'>, kind: CapacityUpgrade['upgrade']) {
  return CAPACITY_UPGRADES.reduce((best, item) => item.upgrade === kind && run.capacityQuestClaims?.includes(item.id)
    ? Math.max(best, item.tier) : best, run.startingCapacity?.[kind] ?? 0);
}

/** A declined quest can appear at another inn or chapel, never twice on the same visit. */
export function resolveCapacityQuest(run: RunState, take: boolean): RunState {
  const quest = capacityQuestVisit(run);
  if (!quest) return run;
  const next: RunState = { ...run, capacityQuestVisits: [...(run.capacityQuestVisits ?? []), quest.visit] };
  if (quest.stage === 'offer' && next.phase.kind === 'rest-site' && next.phase.questApproach) {
    const { questApproach: _approach, ...rest } = next.phase;
    next.phase = { ...rest, outcome: take
      ? { title: 'Quest accepted', detail: quest.title }
      : { title: 'A Quiet Corner', detail: 'The stranger leaves without another word.' } };
  }
  if (!take) return next;
  if (quest.stage === 'offer') return { ...next,
    capacityQuestStarted: { ...run.capacityQuestStarted, [quest.item.id]: capacityQuestMetric(run, quest.item.upgrade) } };
  return { ...next, capacityQuestClaims: [...(run.capacityQuestClaims ?? []), quest.item.id] };
}

/** Stable per-account receipts make the reward permanently one-time after replay. */
export const capacityQuestDrops = (run: Pick<RunState, 'capacityQuestClaims'>) =>
  (run.capacityQuestClaims ?? []).map(item => ({ id: 'capacity:' + item, item }));
