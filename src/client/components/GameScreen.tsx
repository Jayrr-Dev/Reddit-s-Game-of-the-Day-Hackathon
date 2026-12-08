// ===================================================================
// GAME SCREEN (INLINE IN THE POST)
// Loads the day, then hands off to the session: title screen -> run ->
// results, or title screen -> target-dummy practice. Data loading and
// side effects live in hooks; this file only decides which screen is
// showing.
// ===================================================================

import { dailyModeName } from '../../shared/game/features';
import { isAtRunStart } from '../../shared/game/rankedDailyRules';
import { lazy, Suspense, useCallback, useEffect, useState, useRef, type ReactNode } from 'react';
import { showToast } from '@devvit/web/client';
import { HELL_RETURN_CONQUEST_VERSION } from '../../shared/game/conquestAreas';
import { bossRecoveryDeck } from '../../shared/game/bossRecovery';
import type { LocalRecoveryBaseline } from '../../shared/game/runSave';
import { canAccessStoryMode, DEFAULT_CONQUEST_ENABLED, FEATURES, rankedDailyModeName, rankedDailyOn } from '../../shared/game/features';
import type { StarterName } from '../../shared/game/starters';
import { canChooseRegion, regionOfRun } from '../../shared/game/regionRoutes';
import { canOpenHexBox, isRunOver, type RunAction } from '../../shared/game/run';
import type { FinishRunResponse, InitResponse, StartRunResponse } from '../../shared/types/api';
import { useDailyGame } from '../hooks/useDailyGame';
import { useLeaderboard } from '../hooks/useLeaderboard';
import { useRun } from '../hooks/useRun';
import { useProfileLevelSync } from '../hooks/useProfileLevelSync';
import { useRunJourney } from '../hooks/useRunJourney';
import { useRunSubmission } from '../hooks/useRunSubmission';
import { playSound } from '../lib/gameAudio';
import { playAcquisitionSound } from '../lib/acquisitionAudio';
import { storyCurioFor } from '../../shared/game/storyCurios';
import { apiClient } from '../lib/apiClient';
import { PlayerName } from '../lib/playerName';
import { AccountId } from '../lib/accountId';
import { IsAdmin } from '../lib/adminRole';
import { isPlayerViewEnabled, setPlayerViewEnabled } from '../lib/playerView';
import { journeys } from '../lib/journeys';
import { MapExpansionScope, mapExpansionScope, readMapHandoff } from '../lib/mapExpansion';
import { takePlayIntent } from '../lib/expandOnPlay';
import { canFindMindStone, canRememberWithIronRing } from '../../shared/game/mindStone';
import { goldRewardFor } from '../../shared/game/gold';
import { localRunGoldSeed, optionsFor, sinCurioGold } from '../../shared/game/run';
import { regionConqueredSummary } from '../lib/regionSummary';
import type { PlayerBuild } from '../../shared/game/playerBuild';
import { IntroView } from './game/IntroView';
import { RankedDailyDraftView } from './game/RankedDailyDraftView';
import { HexBoxControl } from './game/HexBoxControl';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { Screen } from './ui/Screen';

const EndlessView = lazy(() => import('./game/EndlessView').then(module => ({ default: module.EndlessView })));
const SandboxView = lazy(() => import('./game/SandboxView').then(module => ({ default: module.SandboxView })));

const MikhaelEnding = lazy(() => import('./game/MikhaelEnding').then(module => ({ default: module.MikhaelEnding })));

const MindStoneEncounter = lazy(() => import('./game/MindStoneEncounter').then(module => ({ default: module.MindStoneEncounter })));

const ConquestPrelude = lazy(() => import('./game/ConquestPrelude').then(module => ({ default: module.ConquestPrelude })));
const RegionCrossroads = lazy(() => import('./game/ConquestPrelude').then(module => ({ default: module.RegionCrossroads })));

const StarterPicker = lazy(() => import('./game/StarterPicker').then(module => ({ default: module.StarterPicker })));

const ResultsView = lazy(() => import('./game/ResultsView').then(module => ({ default: module.ResultsView })));

const StoryDefeat = lazy(() => import('./game/VillainRunGame').then(module => ({ default: module.StoryDefeat })));
const VillainRunGame = lazy(() => import('./game/VillainRunGame').then(module => ({ default: module.VillainRunGame })));

// --- TYPES ---
type SessionProps = {
  data: InitResponse;
  onEnterPlayerView?: () => void;
  onExitPlayerView?: () => void;
  startRun: (testVisit?: string, bringCards?: string[], starter?: import('../../shared/game/starters').StarterName) => Promise<StartRunResponse>;
  finishRun: (actions: RunAction[], runId?: string, localRecovery?: LocalRecoveryBaseline) => Promise<FinishRunResponse>;
};

// --- SESSION ---
/** One visit to the post: title screen, any number of runs, results. */
const GameSession = ({ data, startRun, finishRun, onEnterPlayerView, onExitPlayerView }: SessionProps) => {
  const { run, actions, hasProgress, act, restart, profile, attempt, initialRings } = useRun(data.dailyKey, data.accountId, data.localPreview === true);
  const { entries, dailyRunEntries, refresh } = useLeaderboard();
  // Daily Run banks waves while the session stays open, so the home badge follows the server's streak.
  const [streak, setStreak] = useState(data.streak);
  const mapScope = mapExpansionScope(data.accountId, data.dailyKey, run.attempt, profile?.id);
  const [publicStoryEnabled, setPublicStoryEnabled] = useState(data.conquestEnabled ?? DEFAULT_CONQUEST_ENABLED);
  const conquestEnabled = canAccessStoryMode(publicStoryEnabled, data.isAdmin);
  // Endless Run on/off: the server's stored choice wins over the build default.
  const [endlessRun, setEndlessRun] = useState(data.endlessRun ?? FEATURES.endlessRun);
  const showHellReturn = !!profile?.id && (run.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION &&
    run.phase.kind === 'fallen' && !run.earnedNextStashBoon && (run.phase.battlefield?.combat.player.hp ?? run.hp) <= 0;
  const mayRecover = !!profile?.id && !run.earnedNextStashBoon && (!!bossRecoveryDeck(run) || !!run.sealedHexCards?.length);
  const mustSaveRetreat = !!profile?.id && !!run.earnedNextStashBoon;
  const resultsKey = 'villain-run:results-closed:' + profile?.id;
  const [isPlaying, setIsPlaying] = useState(() => {
    if (!conquestEnabled || !hasProgress) return false;
    if (!isRunOver(run)) return !!readMapHandoff(mapScope);
    if (mustSaveRetreat) return true;
    if (!mayRecover && !showHellReturn) return false;
    try { return !window.sessionStorage.getItem(resultsKey); } catch { return true; }
  });
  const [confirmReset, setConfirmReset] = useState(false);
  // The Hex Box is used from the Backpack, so its provider wraps the whole run screen.
  const withHexBox = (content: ReactNode) => profile?.id && canOpenHexBox(run)
    ? <HexBoxControl runId={profile.id} actions={actions} deck={run.deck}
      blocked={run.deck.flatMap((_, index) => !canOpenHexBox(run, index) ? [index] : [])} found={run.foundHexBox === true} onSeal={act}>{content}</HexBoxControl>
    : content;
  const withMapScope = (content: ReactNode) => <MapExpansionScope.Provider value={mapScope}>
    {withHexBox(content)}
    {data.isAdmin && <Button variant="menu" className="admin-run-reset" disabled={isStarting}
      onClick={() => setConfirmReset(true)}>Reset run</Button>}
    {data.isAdmin && confirmReset && <ConfirmDialog title="Reset this run?" confirmLabel="Reset run" cancelLabel="Keep playing"
      onCancel={() => setConfirmReset(false)} onConfirm={() => { setConfirmReset(false); void handleStart(undefined, undefined, true); }}>
      <p>The current run will be replaced. Your profile and earned rewards will be kept.</p>
    </ConfirmDialog>}
  </MapExpansionScope.Provider>;
  const onMainMenu = () => setIsPlaying(false);
  const [choosing, setChoosing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isPracticing, setIsPracticing] = useState(false);
  const [playIntent] = useState(takePlayIntent);
  const [endlessOpen, setEndlessOpen] = useState(playIntent === 'daily');
  const [rankedDraftOpen, setRankedDraftOpen] = useState(false);
  // The Daily Run plays in the Story run slot, so an unfinished Story run is replaced only after a confirm.
  const [confirmReplace, setConfirmReplace] = useState(false);
  // The day's ranked attempt is spent once the server has started it (here or on another device).
  const [hasRanked, setHasRanked] = useState(data.hasStartedRankedRun);
  const [openDevOnReturn, setOpenDevOnReturn] = useState(false);
  const [viewedDefeat, setViewedDefeat] = useState(false);
  const [mindStoneEntry, setMindStoneEntry] = useState<string>();
  const isFallen = run.phase.kind === 'fallen';
  const isFinished = isRunOver(run);
  const canResume = conquestEnabled && hasProgress && !isFinished;
  const canBindOldPrep = !!data.accountId && canResume && !profile && isAtRunStart(run) &&
    run.phase.kind === 'route' && !actions.some(action => action.type === 'chooseStop');

  const latest = useRef(actions);
  useEffect(() => { latest.current = actions; }, [actions]);
  const id = profile?.id;
  const albumPending = useRef(false);
  const storyAction = useCallback((action: RunAction) => {
    if (albumPending.current) return;
    if (action.type !== 'curioAlbumTransfer') { act(action); return; }
    if (!id || data.localPreview) { showToast('Transfers require a signed-in Story run.'); return; }
    albumPending.current = true;
    void apiClient.transferCurioAlbum({ runId: id, actions: latest.current, transfer: action }).then(result => act(result.action),
      failure => showToast(failure instanceof Error ? failure.message : 'Could not transfer the card. Try again.'))
      .finally(() => { albumPending.current = false; });
  }, [act, data.localPreview, id]);
  const curio = run.phase.kind === 'area-camp' ? run.phase.storyCurio : undefined;
  const albumScene = curio && !curio.result && storyCurioFor(curio.id)?.choices.some(option => option.effect.kind === 'albumTransfer') ? curio.id : undefined;
  useEffect(() => {
    if (!id || !isPlaying || !albumScene || albumPending.current || data.localPreview) return;
    const prefix = latest.current;
    let active = true;
    albumPending.current = true;
    void apiClient.progress({ runId: id, actions: prefix }).then(result => {
      if (active && result.albumAction && latest.current === prefix) act(result.albumAction);
    }).catch(() => {}).finally(() => { albumPending.current = false; });
    return () => { active = false; };
  }, [act, albumScene, data.localPreview, id, isPlaying]);
  useEffect(() => {
    if (!id || (!run.goldVictories.length && !run.worldShopPurchases?.length && !run.storyCurioWorldItems?.length && !run.shinigamiTradedApple && !run.foundHexBox && !run.consumedAlbumUtilitySlots?.length && !run.capacityQuestClaims?.length && !run.respecs?.length)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const save = () => apiClient.progress({ runId: id, actions: latest.current }).catch(() => {
      if (active) timer = setTimeout(save, 5000);
    });
    void save();
    return () => { active = false; clearTimeout(timer); };
  }, [id, run.goldVictories.length, run.worldShopPurchases?.length, run.storyCurioWorldItems?.length, run.shinigamiTradedApple, run.foundHexBox, run.consumedAlbumUtilitySlots?.length, run.capacityQuestClaims?.length, run.respecs?.length]);
  const sendLocalRecovery = data.localPreview === true && mayRecover && run.wonRecoveryBoss === true;
  const submit = useCallback((log: RunAction[]) => finishRun(log, id, sendLocalRecovery
    ? { ...(profile && { profile }), attempt, initialRings } : undefined),
    [attempt, finishRun, id, initialRings, profile, sendLocalRecovery]);
  const onSaved = useCallback(() => void refresh(), [refresh]);
  const { submission, reset, retry } = useRunSubmission({
    run,
    actions,
    isActive: isPlaying,
    finishRun: submit,
    onSaved,
  });
  useRunJourney(run, isPlaying);
  useProfileLevelSync(run, act, data.localPreview ? undefined : id, isPlaying);

  /** Claims the run with the server (ranked or practice), then plays. */
  const handleStart = async (build?: PlayerBuild, bringCards?: string[], resetCurrent = false) => {
    if (!conquestEnabled || isStarting || (resetCurrent && !data.isAdmin)) return;
    if (mustSaveRetreat && submission.status !== 'saved') { showToast('Save this retreat before starting again.'); return; }
    if (!resetCurrent && !canResume && !build) {
      playSound('conquestOpen', 1, .8);
      setChoosing(true);
      return;
    }
    setIsStarting(true);
    setViewedDefeat(false);
    try {
      if (resetCurrent || !canResume || canBindOldPrep) {
        const started = await startRun(undefined, bringCards, build?.selected ?? run.rewardStarter);
        if (data.accountId && !started.profile) throw new Error('Could not load your saved character. Try again before starting.');
        restart(started.profile, build ?? started.build);
        playSound('conquestStart', 1, .7);
        reset();
      }
      setChoosing(false);
      journeys.start();
      setIsPlaying(true);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not start the run'
      );
    } finally {
      setIsStarting(false);
    }
  };

  /** Claims today's ranked Daily Run with the drafted deck, then plays it in the Story run slot. */
  const handleRankedDaily = async (starter: StarterName, picks: number[], bringCards: string[]) => {
    if (isStarting) return;
    setIsStarting(true);
    try {
      const started = await apiClient.startRankedDaily(starter, picks, bringCards);
      if (!started.profile) throw new Error('Could not start the Daily Run. Try again.');
      restart(started.profile);
      playSound('conquestStart', 1, .7);
      reset();
      setRankedDraftOpen(false);
      setHasRanked(true);
      journeys.start();
      setIsPlaying(true);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not start the Daily Run');
    } finally {
      setIsStarting(false);
    }
  };

  // --- RESUME A PHONE PLAY TAP ---
  // The feed's Play tap reopened this page in full screen; Story Mode continues here
  // (Daily Run already opened through endlessOpen's initial state).
  useEffect(() => {
    if (playIntent === 'story') void handleStart();
    // Runs once on mount: the intent is a one-shot from the tap that opened this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (endlessOpen && endlessRun) return <Suspense fallback={<Screen>Loading {dailyModeName()}…</Screen>}><EndlessView key={data.dailyKey} data={data} onStreak={setStreak}
    rings={run.character.ringProgress} onBack={() => { setEndlessOpen(false); void refresh(); }} /></Suspense>;
  if (rankedDraftOpen) return <RankedDailyDraftView day={data.dailyKey} accountId={data.accountId} starting={isStarting}
    onBack={() => setRankedDraftOpen(false)} onBegin={(starter, picks, bringCards) => void handleRankedDaily(starter, picks, bringCards)} />;
  if (conquestEnabled && choosing) return <StarterPicker accountId={data.accountId} starting={isStarting} onBack={()=>setChoosing(false)} onConfirm={(build, bringCard) => void handleStart(build, bringCard)} />;
  if (isPracticing)
    return <Suspense fallback={<Screen>Loading Illusion Training…</Screen>}><SandboxView onExit={() => setIsPracticing(false)} /></Suspense>;
  if (!conquestEnabled || !isPlaying) {
    return (<>
      {confirmReplace && <ConfirmDialog title={'Start the ' + rankedDailyModeName() + '?'} confirmLabel="Replace Story run" cancelLabel="Keep Story run"
        onCancel={() => setConfirmReplace(false)} onConfirm={() => { setConfirmReplace(false); setRankedDraftOpen(true); }}>
        <p>Your unfinished Story run will be replaced. Your profile and earned rewards are kept.</p>
      </ConfirmDialog>}
      <IntroView
        key={data.isAdmin ? "admin" : "player"}
        {...(onEnterPlayerView && { onEnterPlayerView: () => { setOpenDevOnReturn(true); onEnterPlayerView(); } })}
        {...(onExitPlayerView && { onExitPlayerView: (openDev = false) => {
          setOpenDevOnReturn(openDev);
          onExitPlayerView();
        } })}
        openDevOnReturn={openDevOnReturn}
        onDevClosed={() => setOpenDevOnReturn(false)}
        profileRings={run.character.ringProgress}
        data={{ ...data, streak }}
        entries={entries}
        dailyRunEntries={dailyRunEntries}
        canResume={canResume}
        isStarting={isStarting}
        conquestEnabled={conquestEnabled}
        publicStoryEnabled={publicStoryEnabled}
        onConquestChange={setPublicStoryEnabled}
        endlessRun={endlessRun}
        onEndlessRunChange={setEndlessRun}
        onStart={() => void handleStart()}
        {...(endlessRun && { onEndless: () => setEndlessOpen(true) })}
        {...(rankedDailyOn() && !!data.accountId && { rankedDaily: { played: hasRanked, onOpen: () => { if (canResume) setConfirmReplace(true); else setRankedDraftOpen(true); } } })}
        resumingRankedDaily={canResume && !!run.rankedDaily}
        onPractice={() => setIsPracticing(true)}
      />
    </>);
  }
  if (run.phase.kind === 'route' && isAtRunStart(run)) {
    const seed = id ?? [data.accountId ?? 'guest', run.dailyKey, run.attempt].join(':');
    return withMapScope(<ConquestPrelude key={seed} seed={seed} options={run.phase.options} worldSeed={run.dailyKey} atlasOptions={at => optionsFor(run, at)}
      runControls={{ run, onAction: act, onMainMenu }}
      onChoose={(option, hellArtifact, approach, hellReroll) => act({ type: 'chooseStop', option, ...(hellArtifact && { hellArtifact }), ...(hellArtifact && hellReroll && { hellReroll: true as const }), ...(approach !== undefined && { approach }) })} />);
  }
  if (run.phase.kind === 'sealing') {
    const goldSeed = id ?? ((run.conquestVersion ?? 0) >= 5 ? localRunGoldSeed(run) : undefined);
    const gold = goldSeed ? goldRewardFor(goldSeed, run.stop, 'champion', run.pandoraEffect, run.area?.battle, run.goldVictories.at(-1)?.waves, run.goldVictories.at(-1)?.pushes, run.goldVictories.at(-1)?.bossGoldPenalty, run.goldVictories.at(-1)?.artifactGoldPercent, run.goldVictories.at(-1)?.worldCurseGoldPercent) : undefined;
    const finish = () => act({ type: 'finishSealing' });
    const stoneKey = id ?? run.dailyKey + ':' + run.attempt;
    const hasMindStone = canFindMindStone(run);
    if (hasMindStone && (mindStoneEntry === stoneKey || run.phase.mindStoneChoice)) {
      return <MindStoneEncounter hasIronRing={canRememberWithIronRing(run.character)} choice={run.phase.mindStoneChoice}
        onChoice={choice => {
          if (choice === 'remember') playAcquisitionSound('Legendary');
          act({ type: 'mindStoneChoice', choice });
        }} onContinue={finish}/>;
    }
    return <MikhaelEnding gold={gold} bossLoot={run.phase.bossLoot} hasMindStone={hasMindStone}
      onContinue={hasMindStone ? () => setMindStoneEntry(stoneKey) : finish} />;
  }
  if (run.phase.kind === 'fallen' && run.phase.battlefield && !viewedDefeat)
    return <StoryDefeat run={run} onContinue={() => setViewedDefeat(true)} />;
  if (isFinished) {
    return (
      <ResultsView
        stats={run.stats}
        // Gold earned counts what was later spent, so shopping never lowers the tally.
        spoils={{ goldEarned: sinCurioGold(run) + (run.sinCurioSpent ?? 0), deckSize: run.deck.length }}
        stashRetreat={mustSaveRetreat}
        mayRecover={mayRecover}
        showHellReturn={showHellReturn}
        onRetrySave={retry}
        conquered={!isFallen}
        ringDrops={run.ringDrops}
        submission={submission}
        entries={entries}
        onPlayAgain={() => void handleStart()}
        onBackToMenu={() => {
          if (mustSaveRetreat && submission.status !== 'saved') { showToast('Save this retreat before leaving.'); return; }
          try { if (mayRecover || showHellReturn) window.sessionStorage.setItem(resultsKey, '1'); } catch { /* optional */ }
          setIsPlaying(false);
        }}
      />
    );
  }
  if (canChooseRegion(run))
    return withMapScope(<RegionCrossroads key={run.stop} stop={run.stop} campaign={run.conquestVersion ?? false}
      conquered={regionOfRun({ ...run, stop: run.stop - 1 })} summary={regionConqueredSummary(run)}
      onChoose={option => act({ type: 'chooseRegion', option })} />);
  return withMapScope(<VillainRunGame run={run} runId={id} onAction={storyAction} onMainMenu={onMainMenu} />);
};

// --- COMPONENT ---
/** Renders loading, error, or the playable session. */
export const GameScreen = () => {
  const { state, startRun, finishRun } = useDailyGame();
  const isReady = state.status === 'ready';
  const [playerView, setPlayerView] = useState(isPlayerViewEnabled);
  const switchView = (enabled: boolean) => { setPlayerViewEnabled(enabled); setPlayerView(enabled); };

  // TELL JOURNEYS THE GAME IS INTERACTIVE (ONCE, AFTER DATA LOADS)
  useEffect(() => {
    if (isReady) journeys.appReady();
  }, [isReady]);

  if (state.status === 'loading') return <Screen>Gathering the horde…</Screen>;
  if (state.status === 'error')
    return <Screen>Something went wrong: {state.message}</Screen>;
  const admin = state.data.isAdmin;
  const asPlayer = admin && playerView;
  const data = asPlayer ? { ...state.data, isAdmin: false } : state.data;
  return (
    <PlayerName.Provider value={data.username}>
      <AccountId.Provider value={data.accountId}>
        <IsAdmin.Provider value={data.isAdmin}>
          <Suspense fallback={<Screen>Loading the next screen…</Screen>}>
          <GameSession key={data.accountId} data={data} startRun={startRun} finishRun={finishRun}
            {...(admin && (asPlayer ? { onExitPlayerView: () => switchView(false) } : { onEnterPlayerView: () => switchView(true) }))} />
          </Suspense>
        </IsAdmin.Provider>
      </AccountId.Provider>
    </PlayerName.Provider>
  );
};
