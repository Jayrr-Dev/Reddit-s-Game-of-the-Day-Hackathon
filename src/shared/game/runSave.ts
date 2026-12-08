import { readCapacityTiers } from './capacityUpgrades.ts';
import { readDefeatedSins } from './secretEncounters.ts';
import {
  createRun,
  isRunAction,
  replayRun,
  runReducer,
  type RunAction,
  type RunState,
} from './run.ts';
import {
  isTwoPathTrait,
  migratePathNodes,
  normalizeTraitNodeIds,
  traitNodeArms,
  traitNodeIds,
  type RingProgress,
  type TraitId,
} from './character.ts';

import { isConquestVersion, type ConquestVersion } from './conquestAreas.ts';
import type { RunProfile } from '../types/api.ts';
import { isCarriedDeck } from './carryCards.ts';
import { isCardId } from './cards.ts';
import { rankedDailyRun, readRankedDaily } from './rankedDaily.ts';
import { isPandoraRunEffect } from './pandora.ts';
import { shopRingIds } from './ringShop.ts';

type SaveStore = {
  length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type LoggedRun = {
  profile?: RunProfile;
  run: RunState;
  actions: RunAction[];
  attempt: number;
  initialRings: RingProgress;
};

/** Original browser save baseline for isolated local-preview recovery only. */
export type LocalRecoveryBaseline = Pick<LoggedRun, 'profile' | 'attempt' | 'initialRings'>;

export type RunSaveSlot = 'story' | 'rankedDaily';
const logKey = (dailyKey: string, slot: RunSaveSlot = 'story') =>
  (slot === 'rankedDaily' ? 'villain-arc:ranked-daily:' : 'villain-arc:run:') + dailyKey;
const isRankedLog = (saved: unknown): boolean => !!saved && typeof saved === 'object' &&
  'profile' in saved && !!saved.profile && typeof saved.profile === 'object' &&
  'rankedDaily' in saved.profile && !!readRankedDaily(saved.profile.rankedDaily);
const savedForSlot = (storage: SaveStore, day: string, slot: RunSaveSlot): unknown => {
  const legacy = read(storage, logKey(day));
  if (slot === 'story') return isRankedLog(legacy) ? null : legacy;
  return read(storage, logKey(day, slot)) ?? (isRankedLog(legacy) ? legacy : null);
};
const awardPrefix = 'villain-arc:ring-awards:';
const awardKey = (state: LoggedRun) =>
  `${awardPrefix}${state.run.dailyKey}:${state.attempt}`;
const emptyProgress = (): RingProgress => ({ bossWins: 0, rareSlots: [] });
const slots = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

const progressOf = (value: unknown): RingProgress => {
  if (!value || typeof value !== 'object') return emptyProgress();
  return {
    bossWins:
      'bossWins' in value &&
      typeof value.bossWins === 'number' &&
      Number.isSafeInteger(value.bossWins)
        ? Math.max(0, value.bossWins)
        : 0,
    rareSlots:
      'rareSlots' in value && Array.isArray(value.rareSlots)
        ? slots(
            value.rareSlots.filter(
              (n): n is number => Number.isInteger(n) && n >= 6 && n <= 10
            )
          )
        : [],
  };
};

const read = (storage: SaveStore, key: string): unknown => {
  const raw = storage.getItem(key);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** Each daily attempt contributes its own delta exactly once, even when its log is replayed. */
const lifetimeRings = (storage: SaveStore): RingProgress => {
  let bossWins = 0;
  const rareSlots: number[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(awardPrefix)) continue;
    const earned = progressOf(read(storage, key));
    bossWins += earned.bossWins;
    rareSlots.push(...earned.rareSlots);
  }
  return { bossWins, rareSlots: slots(rareSlots) };
};

const newAttempt = (
  day: string,
  initialRings: RingProgress,
  attempt: number
): LoggedRun => ({
  run: createRun(day, initialRings, attempt),
  initialRings,
  attempt,
  actions: [],
});

/**
 * Old saves recorded arbitrary node IDs. Replay their buys and refunds as the
 * equivalent next node or tip on that arm, keeping the same number of points.
 * Keep the original IDs during conversion so refunding an old interior node
 * removes exactly one tip even after later purchases on the same arm.
 */
const restoreActions = (
  day: string,
  raw: unknown[],
  initialRings: RingProgress,
  attempt: number,
  connected: boolean,
  legacyProgression: boolean,
  conquestVersion?: ConquestVersion,
  xpStartWins?: number,
  legacyVigor = false,
  localMaps = false,
  traitRuleVersion = 0,
  initialRun?: RunState
): LoggedRun => {
  const valid = raw.filter(isRunAction);
  const needsConversion = (action: RunAction) => action.type === 'setTraitNode' &&
    (!connected || (!initialRun?.character.legacyTraitLayout && isTwoPathTrait(action.trait) && traitRuleVersion < (action.trait === 'vigor' ? 6 : action.trait === 'intelligence' ? 8 : action.trait === 'strength' ? 9 : action.trait === 'scorn' ? 10 : 7)));
  if (!valid.some(needsConversion))
    return {
      run: initialRun ? valid.reduce(runReducer, initialRun) : replayRun(day, valid, initialRings, attempt, 0, [], undefined, conquestVersion !== undefined ? 1 : undefined, undefined, legacyProgression, conquestVersion, xpStartWins, legacyVigor, 0, [], localMaps),
      actions: valid,
      initialRings,
      attempt,
    };
  let run = initialRun ?? createRun(day, initialRings, attempt, 0, [], undefined, conquestVersion !== undefined ? 1 : undefined, undefined, legacyProgression, conquestVersion, xpStartWins, legacyVigor, 0, [], localMaps);
  const actions: RunAction[] = [];
  const previousIds = new Map<TraitId, readonly number[]>();
  for (const action of valid) {
    const character = run.character;
    if (action.type === 'setTraitNode' && needsConversion(action)) {
      const { trait, node, owned } = action;
      const current = traitNodeIds(
        character.traits,
        character.traitNodes,
        trait
      );
      const selected = previousIds.get(trait) ?? current;
      if (selected.includes(node) === owned) continue;
      const originalIds = owned
        ? [...selected, node]
        : selected.filter((id) => id !== node);
      const desired = normalizeTraitNodeIds(trait, originalIds);
      const order = [1, ...Object.values(traitNodeArms(trait)).flat()];
      const removals = order
        .filter((id) => current.includes(id) && !desired.includes(id))
        .reverse();
      const additions = order.filter(
        (id) => !current.includes(id) && desired.includes(id)
      );
      const changes = [
        ...removals.map((id) => ({ ...action, node: id, owned: false })),
        ...additions.map((id) => ({ ...action, node: id, owned: true })),
      ];
      let candidate = run;
      for (const change of changes) candidate = runReducer(candidate, change);
      const result = traitNodeIds(
        candidate.character.traits,
        candidate.character.traitNodes,
        trait
      );
      if (
        result.length !== desired.length ||
        !desired.every((id) => result.includes(id))
      )
        continue;
      run = candidate;
      actions.push(...changes);
      previousIds.set(trait, originalIds);
    } else {
      const next = runReducer(run, action);
      if (next === run && !connected) continue;
      for (const trait of ['vigor', 'strength', 'dexterity', 'intelligence', 'scorn'] as const)
        if (next.character.traits[trait] === 0 && character.traits[trait] > 0) previousIds.delete(trait);
      if ('trait' in action && action.type !== 'setTraitNode') {
        const path = next.character.traitPaths?.[action.trait];
        const rawIds = path
          ? migratePathNodes(action.trait, path)
          : Array.from(
              { length: next.character.traits[action.trait] },
              (_, i) => i + 1
            );
        previousIds.set(action.trait, rawIds);
      }
      run = next;
      actions.push(action);
    }
  }
  return { run, actions, initialRings, attempt };
};

const isWinBaseline = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export const restoreLoggedRun = (
  day: string,
  storage?: SaveStore,
  localMaps = false,
  slot: RunSaveSlot = 'story'
): LoggedRun => {
  if (storage) {
    try {
      const saved = savedForSlot(storage, day, slot);
      if (Array.isArray(saved)) {
        return restoreActions(day, saved, emptyProgress(), 0, false, true, undefined, undefined, false, localMaps);
      }
      if (
        saved &&
        typeof saved === 'object' &&
        'actions' in saved &&
        Array.isArray(saved.actions) &&
        'attempt' in saved &&
        typeof saved.attempt === 'number' &&
        Number.isSafeInteger(saved.attempt) &&
        saved.attempt >= 0 &&
        'initialRings' in saved
      ) {
        const initialRings = progressOf(saved.initialRings);
        if ('profile' in saved && saved.profile && typeof saved.profile === 'object' &&
          'id' in saved.profile && typeof saved.profile.id === 'string' &&
          'wins' in saved.profile && typeof saved.profile.wins === 'number' && Number.isSafeInteger(saved.profile.wins)) {
          const startingCapacity = 'startingCapacity' in saved.profile ? readCapacityTiers(saved.profile.startingCapacity) : undefined;
          const profile = { ...('startingStashBoon' in saved.profile && saved.profile.startingStashBoon === true && { startingStashBoon: true as const }), ...(startingCapacity && { startingCapacity }), id: saved.profile.id, wins: saved.profile.wins, ...('shopRings' in saved.profile && { shopRings: shopRingIds(saved.profile.shopRings) }),
            ...('pandoraEffect' in saved.profile && isPandoraRunEffect(saved.profile.pandoraEffect) && { pandoraEffect: saved.profile.pandoraEffect }),
            ...('progressionVersion' in saved.profile && saved.profile.progressionVersion === 2 && { progressionVersion: 2 as const }),
            ...('vigorVersion' in saved.profile && saved.profile.vigorVersion === 1 && { vigorVersion: 1 as const }),
            ...('startingTomes' in saved.profile && isWinBaseline(saved.profile.startingTomes) && { startingTomes: saved.profile.startingTomes }),
            ...('spoilsFive' in saved.profile && saved.profile.spoilsFive === true && { spoilsFive: true as const }),
            ...('xpStartWins' in saved.profile && isWinBaseline(saved.profile.xpStartWins) && { xpStartWins: saved.profile.xpStartWins }),
            ...('defeatedSins' in saved.profile && { defeatedSins: readDefeatedSins(saved.profile.defeatedSins) }),
            ...('bonusXp' in saved.profile && typeof saved.profile.bonusXp === 'number' && Number.isSafeInteger(saved.profile.bonusXp) && { bonusXp: saved.profile.bonusXp }),
            ...('conquestVersion' in saved.profile && isConquestVersion(saved.profile.conquestVersion) && { conquestVersion: saved.profile.conquestVersion }),
            ...('cardRules' in saved.profile && saved.profile.cardRules === 1 && { cardRules: 1 as const }),
            ...('carriedCards' in saved.profile && isCarriedDeck(saved.profile.carriedCards) && { carriedCards: saved.profile.carriedCards }),
            ...('carriedCard' in saved.profile && isCardId(saved.profile.carriedCard) && { carriedCard: saved.profile.carriedCard }) };
          const actions = saved.actions.filter(isRunAction);
          const rankedDaily = 'rankedDaily' in saved.profile ? readRankedDaily(saved.profile.rankedDaily) : undefined;
          if (rankedDaily) Object.assign(profile, { rankedDaily });
          const initialRun = rankedDaily ? rankedDailyRun(day, { ...profile, rankedDaily }, initialRings, saved.attempt, localMaps) : createRun(day, initialRings, saved.attempt, profile.wins, profile.shopRings, profile.pandoraEffect, profile.cardRules, profile.carriedCards ?? profile.carriedCard, profile.progressionVersion !== 2, profile.conquestVersion, profile.xpStartWins, profile.vigorVersion !== 1, profile.bonusXp, profile.defeatedSins, localMaps, profile.spoilsFive, profile.id, profile.startingTomes, profile.startingCapacity, profile.startingStashBoon);
          const traitVersion = 'traitRuleVersion' in saved && typeof saved.traitRuleVersion === 'number' ? saved.traitRuleVersion : 0;
          return { ...restoreActions(day, actions, initialRings, saved.attempt, true, false, undefined, undefined, false, localMaps, traitVersion, initialRun), profile };
        }
        return restoreActions(
          day,
          saved.actions,
          initialRings,
          saved.attempt,
          'traitRuleVersion' in saved && (saved.traitRuleVersion === 5 || saved.traitRuleVersion === 6 || saved.traitRuleVersion === 7 || saved.traitRuleVersion === 8 || saved.traitRuleVersion === 9 || saved.traitRuleVersion === 10),
          !('progressionVersion' in saved && saved.progressionVersion === 2),
          'conquestVersion' in saved && isConquestVersion(saved.conquestVersion) ? saved.conquestVersion : undefined,
          'xpStartWins' in saved && isWinBaseline(saved.xpStartWins) ? saved.xpStartWins : undefined,
          !('vigorVersion' in saved && saved.vigorVersion === 1),
          localMaps,
          'traitRuleVersion' in saved && typeof saved.traitRuleVersion === 'number' ? saved.traitRuleVersion : 0
        );
      }
      return newAttempt(day, slot === 'story' ? lifetimeRings(storage) : emptyProgress(), 0);
    } catch {
      /* Storage may be unavailable in a webview. */
    }
  }
  return newAttempt(day, emptyProgress(), 0);
};

export const saveLoggedRun = (state: LoggedRun, storage?: SaveStore, slot: RunSaveSlot = state.profile?.rankedDaily ? 'rankedDaily' : 'story'): void => {
  if (!storage) return;
  try {
    const current = state.run.character.ringProgress;
    const bossWins = Math.max(
      0,
      current.bossWins - state.initialRings.bossWins
    );
    const newSlots = current.rareSlots.filter(
      (index) => !state.initialRings.rareSlots.includes(index)
    );
    if (slot === 'story' && (bossWins || newSlots.length)) {
      const key = awardKey(state);
      const earned = progressOf(read(storage, key));
      const rareSlots = slots([...earned.rareSlots, ...newSlots]);
      if (
        bossWins > earned.bossWins ||
        rareSlots.length !== earned.rareSlots.length
      )
        storage.setItem(
          key,
          JSON.stringify({
            bossWins: Math.max(earned.bossWins, bossWins),
            rareSlots,
          })
        );
    }
    const day = state.run.dailyKey;
    const key = logKey(day, slot);
    // An existing Daily used the Story key. Copy it before any Story write replaces it.
    if (slot === 'story' && isRankedLog(read(storage, key)) && !storage.getItem(logKey(day, 'rankedDaily'))) {
      const legacy = storage.getItem(key);
      if (legacy) storage.setItem(logKey(day, 'rankedDaily'), legacy);
    }
    const old = savedForSlot(storage, day, slot);
    if (
      old &&
      typeof old === 'object' &&
      'attempt' in old &&
      typeof old.attempt === 'number' &&
      (old.attempt > state.attempt ||
        (old.attempt === state.attempt &&
          'traitRuleVersion' in old &&
          old.traitRuleVersion === 10 &&
          'actions' in old &&
          Array.isArray(old.actions) &&
          old.actions.length > state.actions.length))
    )
      return;
    storage.setItem(
      key,
      JSON.stringify({
        traitRuleVersion: 10,
        ...(!state.run.character.legacyProgression && { progressionVersion: 2 }),
        ...(!state.run.character.legacyVigor && { vigorVersion: 1 }),
        ...(state.run.conquestVersion && { conquestVersion: state.run.conquestVersion }),
        ...(!state.profile && state.run.character.scaledExperience && { xpStartWins: 0 }),
        profile: state.profile,
        initialRings: state.initialRings,
        attempt: state.attempt,
        actions: state.actions,
      })
    );
  } catch {
    /* Continue playing when storage is full or disabled. */
  }
};

export const restartLoggedRun = (
  state: LoggedRun,
  storage?: SaveStore,
  localMaps = false,
  slot: RunSaveSlot = state.profile?.rankedDaily ? 'rankedDaily' : 'story'
): LoggedRun => {
  if (state.actions.length) saveLoggedRun(state, storage, slot);
  let initialRings = slot === 'story' ? state.run.character.ringProgress : emptyProgress();
  if (storage) {
    try {
      const latest = savedForSlot(storage, state.run.dailyKey, slot);
      if (
        latest &&
        typeof latest === 'object' &&
        'attempt' in latest &&
        typeof latest.attempt === 'number' &&
        (latest.attempt > state.attempt ||
          (!state.actions.length &&
            latest.attempt === state.attempt &&
            'actions' in latest &&
            Array.isArray(latest.actions) &&
            latest.actions.length > 0))
      )
        return restoreLoggedRun(state.run.dailyKey, storage, localMaps, slot);
      const earned = slot === 'story' ? lifetimeRings(storage) : emptyProgress();
      initialRings = {
        bossWins: Math.max(earned.bossWins, initialRings.bossWins),
        rareSlots: slots([...earned.rareSlots, ...initialRings.rareSlots]),
      };
    } catch {
      /* Keep progress in memory when storage is unavailable. */
    }
  }
  return newAttempt(
    state.run.dailyKey,
    initialRings,
    state.attempt + (state.actions.length ? 1 : 0)
  );
};
