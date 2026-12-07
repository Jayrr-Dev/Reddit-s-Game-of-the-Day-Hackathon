import { CAPACITY_UPGRADES, type CapacityUpgrade, type CapacityUpgradeId } from './capacityUpgrades.ts';
import { CAPACITY_GOALS_CONQUEST_VERSION, GUARANTEED_INN_DRINK_CONQUEST_VERSION, INN_DRINK_CONQUEST_VERSION, RUN_GEAR_QUEST_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION } from './conquestAreas.ts';
import { HALF_DESTROY_QUESTS_CONQUEST_VERSION } from '../constants/halfDestroyQuests.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { stopSeed } from './kingdom.ts';
import { nextInt } from './rng.ts';
import { shrineVisit } from './shrineBlessing.ts';
import type { RunState } from './run.ts';

const QUEST_COPY = {
  'wayfarer-cache': ["A Place to Rest","A traveler left me once, darling. I kept his chest empty all these years. Show me you know what to let go of, and maybe I'll let you stay a while."],
  'hollow-lockbox': ["The Empty Compartment","Hear that rattle? Nothing in the compartment, sweetheart. Hasn't been for years. Something in there just can't let go. I know the feeling."],
  'vault-of-embers': ["The Last Hearth","I know every ember by name. They won't tell me what's under them. Perhaps they'll warm up to you. I certainly have."],
  'wayfarer-pack': ["A Pilgrim's Load","A pilgrim left his gear here. Said the road had worn it out. The stitching was fine. It was the pilgrim who'd had enough."],
  'hollow-satchel': ["The Long Road","Every patch on this satchel is a place I've been. Half those places aren't there anymore. Bring me iron that still remembers where it came from."],
  'endless-knapsack': ["More Than It Holds","This thing lands like it weighs nothing. Saw a devil stuff a crown in it once. The crown never hit bottom."],
  'pilgrim-sling': ["A Knot for the Road","Tie it tight. The road remembers what falls from it. My portraits have rather the same habit."],
  'veil-satchel': ["Across the Veil","Keep your shadow on this side of the screen. It reached for something last time and took me all night to get it back."],
  'hellbound-reliquary': ["What the Fire Leaves","The candles will not burn by that reliquary. I've decided to take the hint. If you hear someone call your name, it isn't me."],
} as const satisfies Record<CapacityUpgradeId, readonly [string, string]>;

export const CAPACITY_QUEST_HOSTS = {
  stash: { name: 'Wick Underwing', region: 'Veiled Wilds', art: 'quest-moth',
    greeting: '“Nothing you burn is ever really gone, gorgeous. Sometimes it leaves a little room behind. Room for two, even.”' },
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
// --- STASH (DESTROY) TARGETS ---
/** Half the original Destroy counts, rounded up (Conquest v124+). */
const HALF_STASH_TARGETS = CAPACITY_TARGETS.stash.map(count => Math.ceil(count / 2));
/** True when the run uses the halved Destroy counts; menus without a run show the latest rules. */
const halfDestroyQuests = (run?: Pick<RunState, 'conquestVersion'>) =>
  !run || (run.conquestVersion ?? 0) >= HALF_DESTROY_QUESTS_CONQUEST_VERSION;
/** The base target for a quest tier, with the run's Destroy rules applied. */
function capacityTarget(item: CapacityUpgrade, halfDestroy: boolean): number {
  if (item.upgrade === 'stash' && halfDestroy) return HALF_STASH_TARGETS[item.tier - 1]!;
  return CAPACITY_TARGETS[item.upgrade][item.tier - 1]!;
}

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
export function capacityQuestObjective(item: CapacityUpgrade, legacy = false, unlocked = 0, newGearRules = true, halfDestroy = true): string {
  if (legacy) return 'Win a battle, then return to an inn or chapel.';
  const target = capacityTarget(item, halfDestroy);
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

export function capacityQuestProgress(run: RunState, item: CapacityUpgrade) {
  const legacy = (run.conquestVersion ?? 0) < CAPACITY_GOALS_CONQUEST_VERSION;
  const acceptedWith = run.capacityQuestStarted?.[item.id];
  if (acceptedWith === undefined) return;
  const progress = capacityQuestMetric(run, item.upgrade);
  const gear = runGearQuest(run);
  let current = progress;
  const halfDestroy = halfDestroyQuests(run);
  let target = capacityTarget(item, halfDestroy);
  if (legacy) { current -= acceptedWith; target = 1; }
  else if (item.upgrade === 'backpack' && gear) {
    const { found, count } = backpackRunProgress(run, item.tier);
    current = found;
    target = count;
  } else if (item.upgrade === 'carry') target = illusionQuestTarget(item.tier, acceptedWith);
  else if (item.upgrade === 'backpack') current -= acceptedWith;
  return { current, target, objective: capacityQuestObjective(item, legacy, acceptedWith, gear, halfDestroy) };
}

function questReady(run: RunState, item: CapacityUpgrade): boolean {
  const progress = capacityQuestProgress(run, item);
  return !!progress && progress.current >= progress.target;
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
  const guaranteedDrink = approach === 'drink' && (run.conquestVersion ?? 0) >= GUARANTEED_INN_DRINK_CONQUEST_VERSION;
  if (!quest || (!guaranteedDrink && nextInt(stopSeed(run.dailyKey, 'capacity-quest:' + run.attempt + ':' + visit, run.stop), 100)[0] >= capacityOfferChance(approach === 'drink' ? 'drink' : place, unfinished))) return;
  return { ...quest, visit, place, objective: capacityQuestObjective(quest.item, legacy, capacityQuestMetric(run, quest.item.upgrade), runGearQuest(run), halfDestroyQuests(run)), stage: 'offer' as const };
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
