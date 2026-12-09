import { acquisitionCueOf, type AcquisitionCue } from '../lib/acquisition';
import { isLegendaryGain } from '../lib/acquisitionRarity';
import { useAcquisitionCue } from './useAcquisitionCue';
import { CLASS_SPOILS_CONQUEST_VERSION, LATEST_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, TEN_CARD_STARTERS_CONQUEST_VERSION } from '../../shared/game/conquestAreas';
import { useCallback, useEffect, useReducer } from 'react';
import { localBuild } from '../lib/playerBuild';
import { starterDeck, validStarter } from '../../shared/game/starters';
import type { PlayerBuild } from '../../shared/game/playerBuild';
import { canAdoptLastingRecycle, canAdoptShortBattleTrials, createRun, runReducer, startsFirstWaveHome, usesLastAllRun, type RunAction } from '../../shared/game/run';
import {
  restartLoggedRun,
  restoreLoggedRun,
  saveLoggedRun,
  type LoggedRun,
  type RunSaveSlot,
} from '../../shared/game/runSave';
import { rankedDailyRun } from '../../shared/game/rankedDaily';

const browserStore = (accountId?: string) => {
  try {
    const store = window.localStorage;
    if (!accountId) return store;
    const prefix = accountId + '/';
    return { get length() { return store.length; }, key(i: number) {
      const key = store.key(i);
      return key?.startsWith(prefix) ? key.slice(prefix.length) : null;
    }, getItem: (k: string) => store.getItem(prefix + k), setItem: (k: string, v: string) => store.setItem(prefix + k, v) };
  } catch {
    return undefined;
  }
};

type RunEvent =
  { type: 'act'; action: RunAction } | { type: 'restart'; state: LoggedRun } | { type: 'resumeView'; state: LoggedRun };
type AudibleRun = LoggedRun & { acquisitionCue?: AcquisitionCue | undefined };
const loggedRunReducer = (state: AudibleRun, event: RunEvent): AudibleRun => {
  if (event.type === 'restart') return event.state;
  if (event.type === 'resumeView') {
    const next = event.state;
    const sameRun = next.attempt === state.attempt && next.profile?.id === state.profile?.id;
    const extendsLog = next.actions.length > state.actions.length &&
      state.actions.every((action, index) => JSON.stringify(action) === JSON.stringify(next.actions[index]));
    return sameRun && extendsLog ? next : state;
  }
  const run = runReducer(state.run, event.action);
  return run === state.run
    ? state
    : { ...state, run, actions: [...state.actions, event.action],
      acquisitionCue: acquisitionCueOf(state.run, run, event.action, isLegendaryGain) ?? state.acquisitionCue };
};

export const useRun = (dailyKey: string, accountId?: string, localMaps = false, slot: RunSaveSlot = 'story') => {
  const [state, send] = useReducer(loggedRunReducer, dailyKey, (day): AudibleRun =>
    restoreLoggedRun(day, browserStore(accountId), localMaps, slot)
  );
  useAcquisitionCue(state.acquisitionCue);
  useEffect(() => saveLoggedRun(state, browserStore(accountId), slot), [state, accountId, slot]);
  useEffect(() => {
    // Reddit can recreate the view. On return, take any actions played in the larger view.
    const resumeView = () => send({ type: 'resumeView', state: restoreLoggedRun(dailyKey, browserStore(accountId), localMaps, slot) });
    window.addEventListener('focus', resumeView);
    return () => window.removeEventListener('focus', resumeView);
  }, [dailyKey, accountId, localMaps, slot]);
  // FIRST WAVE (Sam, 2026-12-06): runs issued before v84 adopt the no-Arriving first wave
  // from now on. It is a logged action, so the server's replay matches the client.
  // Only a run already under way: an empty log must stay empty so a fresh run can still be set up.
  const needsFirstWaveHome = state.actions.length > 0 && !startsFirstWaveHome(state.run);
  useEffect(() => {
    if (needsFirstWaveHome) send({ type: 'act', action: { type: 'firstWaveHome' } });
  }, [needsFirstWaveHome]);
  // RUN-WIDE USES (Sam, 2026-12-06): runs issued before v91 count Uses across the run from now on.
  const needsRunWideUses = state.actions.length > 0 && !usesLastAllRun(state.run);
  useEffect(() => {
    if (needsRunWideUses) send({ type: 'act', action: { type: 'runWideUses' } });
  }, [needsRunWideUses]);
  const needsLastingRecycle = state.actions.length > 0 && canAdoptLastingRecycle(state.run);
  useEffect(() => {
    if (needsLastingRecycle) send({ type: 'act', action: { type: 'lastingRecycle' } });
  }, [needsLastingRecycle]);
  const needsShortBattleTrials = slot === 'story' && state.actions.length > 0 && canAdoptShortBattleTrials(state.run);
  useEffect(() => {
    if (needsShortBattleTrials) send({ type: 'act', action: { type: 'shortBattleTrials' } });
  }, [needsShortBattleTrials]);
  const act = useCallback(
    (action: RunAction) => send({ type: 'act', action: localMaps && action.type === 'chooseStop' ? { ...action, localBranches: true } : action }),
    [localMaps]
  );
  const restart = useCallback((profile?: LoggedRun["profile"], build?: PlayerBuild) => {
    const next = restartLoggedRun(state, browserStore(accountId), localMaps, slot);
    if (!next.actions.length && profile) {
      next.profile = profile;
      next.run = profile.rankedDaily ? rankedDailyRun(dailyKey, { ...profile, rankedDaily: profile.rankedDaily }, next.initialRings, next.attempt, localMaps) : createRun(dailyKey, next.initialRings, next.attempt, profile.wins, profile.shopRings, profile.pandoraEffect, profile.cardRules, profile.carriedCards ?? profile.carriedCard, profile.progressionVersion !== 2, profile.conquestVersion, profile.xpStartWins, profile.vigorVersion !== 1, profile.bonusXp, profile.defeatedSins, localMaps, profile.spoilsFive, profile.id, profile.startingTomes, profile.startingCapacity, profile.startingStashBoon);
    }
    if (!next.actions.length && !profile) {
      next.run = createRun(dailyKey, next.initialRings, next.attempt, 0, [], undefined, 1, undefined, false, localMaps ? LATEST_CONQUEST_VERSION : CLASS_SPOILS_CONQUEST_VERSION, 0, false, 0, [], localMaps);
    }
    // A ranked Daily run starts from scratch: only its drafted deck, no profile skills or traits.
    const ranked = next.run.rankedDaily;
    if (!next.actions.length && ranked && profile?.storyStarter) {
      const action: RunAction = { type: 'starterDeck', favorStarter: true, name: profile.storyStarter, cards: [...ranked.deck] };
      next.run = runReducer(next.run, action);
      next.actions = [action];
    }
    if (!next.actions.length) {
      const chosen = build ?? localBuild(accountId);
      const actions:RunAction[] = [...chosen.character];
      const upgraded = (next.run.conquestVersion ?? 0) >= STORY_POLISH_CONQUEST_VERSION;
      const tenCards = (next.run.conquestVersion ?? 0) >= TEN_CARD_STARTERS_CONQUEST_VERSION;
      const swapsVersion = next.run.conquestVersion ?? 0;
      const saved = chosen.decks[chosen.selected];
      const cards = saved && validStarter(chosen.selected, saved, upgraded, tenCards, swapsVersion) ? saved : starterDeck(chosen.selected, upgraded, tenCards, swapsVersion);
      actions.unshift({type:'starterDeck',favorStarter:true,name:chosen.selected,cards});
      for(const action of actions) {
        const updated=runReducer(next.run,action);
        if(updated!==next.run){ next.run=updated; next.actions = [...next.actions,action]; }
      }
    }
    saveLoggedRun(next, browserStore(accountId), slot);
    send({ type: 'restart', state: next });
  }, [state, accountId, dailyKey, localMaps, slot]);
  return {
    run: state.run,
    actions: state.actions,
    profile: state.profile,
    attempt: state.attempt,
    initialRings: state.initialRings,
    hasProgress: state.actions.length > 0,
    act,
    restart,
  } as const;
};
