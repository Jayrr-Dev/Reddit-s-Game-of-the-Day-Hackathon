import { dailyModeName } from '../../../shared/game/features';
import { useAcquisitionCue } from '../../hooks/useAcquisitionCue';
import { acquisitionCueOf, type AcquisitionCue } from '../../lib/acquisition';
import { isLegendaryGain } from '../../lib/acquisitionRarity';
import { getCard, type CardId } from '../../../shared/game/cards';
import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { CLASS_POOL_OFFER_ENDLESS_VERSION, createEndless, draftBorrowedOffers, draftPowerTargets, draftPandoraReward, CAPSTONE_COST_ENDLESS_VERSION, ENDLESS_BATTLE_VERSION, GUARD_EXPANSION_ENDLESS_VERSION, endlessClearedWaves, endlessDraftCardChoiceBonus, endlessWaveNumber, isEndlessBattleVersion, PRE_WILD_IMBUE_ENDLESS_VERSION, STARTERS_APART_ENDLESS_VERSION, VITAL_POWERS_ENDLESS_VERSION, WILD_IMBUE_ENDLESS_VERSION, reduceEndless, restoreEndlessProfile, withDraftBorrowedPowers, type EndlessBattleVersion, type EndlessProfile } from '../../../shared/game/endless';
import { progressionFromWins, type RingProgress } from '../../../shared/game/character';
import type { InitResponse, StreakSummary } from '../../../shared/types/api';
import { CommentScoreButton } from './CommentScoreButton';
import { apiClient } from '../../lib/apiClient';
import { localBuild } from '../../lib/playerBuild';
import { getVolume, playSound, subscribeVolume } from '../../lib/gameAudio';
import { STARTER_THEMES, useMapAudio } from '../../lib/mapAudio';
import { useGameSettings } from '../../hooks/useGameSettings';
import type { StarterName } from '../../../shared/game/starters';
import { draftPickProgress, draftRefreshesLeft, endlessDraftSize, isSavedEndlessDraft, pendingDraftPandora, pendingDraftPower, draftPandoraAt, draftStarterCards, type EndlessDraft } from '../../../shared/game/endlessDraft';
import { canAdoptLastingRecycle, isRunAction, isRunOver, type RunAction, type RunState } from '../../../shared/game/run';
import { endlessDraftMove, isEndlessDraftMove, readEndlessXpCap, type EndlessDraftMove, type EndlessPayout, type EndlessRewardStart } from '../../../shared/game/endlessPayout';
import { MAX_RUN_ACTIONS } from '../../../shared/game/rules';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { MenuBackButton } from '../ui/MenuBackButton';
import { StatTile } from '../ui/StatTile';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import dailyPainting from '../../assets/npcs/sin-curio-wrath.webp';
import '../ui/fantasyFrame.css';
import './dailyLanding.css';
import { VillainRunGame } from './VillainRunGame';
import { BagDraftScope } from '../../hooks/useSavedBag';
import { dailyPandoraArtifact } from '../../../shared/game/pandoraArtifacts';
import { EndlessDraftView } from './EndlessDraftView';
import { BorrowedPowerChoices } from './BorrowedPowerView';
import { EndlessDraftTools } from './EndlessDraftTools';
import { ProfileView } from './ProfileView';
import { PANDORA_BOX_NAME } from '../../../shared/game/ringShop';
import { MysteryChest, MysteryReveal } from './menu/MysteryReveal';

/** A drafted card stashes into the deck; a Legendary one gets the Legendary fanfare. */
const draftPickCue = (id: CardId | undefined): AcquisitionCue =>
  ({ kind: 'card', ...(id && getCard(id).rarity === 'legendary' && { legendary: true }) });

type Session = { acquisitionCue?: AcquisitionCue | undefined; day: string; run: RunState; actions: RunAction[]; best: number; started: boolean; draft: EndlessDraft | null;
  lastDraftNumber?: number; profile?: EndlessProfile; battleVersion?: EndlessBattleVersion; rewardRunId?: string; rewardXpCap?: number; draftMoves?: EndlessDraftMove[] };
type Event = EndlessDraftMove | { type: 'act'; action: RunAction } | { type: 'newDraft'; cardChoiceBonus?: 1; start?: EndlessRewardStart } |
  { type: 'begin'; profile: EndlessProfile } | { type: 'discardDraft' };
type Page = 'menu' | 'draft' | 'profile' | 'battle';

/** Restore only this account's Endless log for the date. */
function restore(day: string, key: string): Session {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (value && typeof value === 'object' && 'actions' in value && Array.isArray(value.actions) &&
        value.actions.length <= MAX_RUN_ACTIONS && value.actions.every(isRunAction)) {
      const actions = value.actions;
      const best = 'best' in value && typeof value.best === 'number' && Number.isSafeInteger(value.best) && value.best > 0 ? value.best : 0;
      const draft = 'draft' in value && isSavedEndlessDraft(value.draft) ? value.draft : null;
      const lastDraftNumber = 'lastDraftNumber' in value && typeof value.lastDraftNumber === 'number' &&
        Number.isSafeInteger(value.lastDraftNumber) && value.lastDraftNumber > 0 ? value.lastDraftNumber : undefined;
      const started = actions.length > 0 || ('started' in value && value.started === true);
      const deck = started && draft && draft.cards.length === endlessDraftSize(draft) ? draft.cards : undefined;
      const battleVersion = 'battleVersion' in value && isEndlessBattleVersion(value.battleVersion)
        ? value.battleVersion : undefined;
      const rewardRunId = 'rewardRunId' in value && typeof value.rewardRunId === 'string' ? value.rewardRunId : undefined;
      const rewardXpCap = 'rewardXpCap' in value ? readEndlessXpCap(value.rewardXpCap) : undefined;
      const draftMoves = 'draftMoves' in value && Array.isArray(value.draftMoves) && value.draftMoves.every(isEndlessDraftMove) ? value.draftMoves : undefined;
      const profile = 'profile' in value ? restoreEndlessProfile(value.profile) : undefined;
      const restored = createEndless(day, deck, battleVersion, profile, draft?.starter);
      const initial: RunState = rewardRunId ? restored : { ...restored, localUnsignedEndless: true };
      const prepared = deck ? withDraftBorrowedPowers(initial, day, draft) : initial;
      return { day, run: actions.reduce(reduceEndless, prepared), actions, best, started, draft,
        ...(rewardRunId && { rewardRunId }), ...(rewardXpCap !== undefined && { rewardXpCap }), ...(draftMoves && { draftMoves }), ...(lastDraftNumber && { lastDraftNumber }), ...(battleVersion && { battleVersion }), ...(profile && { profile }) };
    }
  } catch { /* A local save is optional. */ }
  return { day, run: createEndless(day), actions: [], best: 0, started: false, draft: null };
}

/** Keep score and saved actions together so returning to the title never spends a conquest. */
function update(session: Session, event: Event): Session {
  const { draft, started } = session;
  if (event.type === 'discardDraft') {
    if (started || !draft) return session;
    const { rewardRunId: _rewardRunId, rewardXpCap: _rewardXpCap, draftMoves: _draftMoves, ...rest } = session;
    return { ...rest, draft: null, lastDraftNumber: draft.number };
  }
  if (event.type === 'newDraft') {
    if (started && !isRunOver(session.run)) return session;
    const { rewardRunId: _rewardRunId, rewardXpCap: _rewardXpCap, draftMoves: _draftMoves, ...rest } = session;
    const { start } = event;
    return { ...rest, actions: [], started: false, draft: { number: start?.number ?? (draft?.number ?? session.lastDraftNumber ?? 0) + 1, cards: [],
      ...(event.cardChoiceBonus && { cardChoiceBonus: event.cardChoiceBonus }),
      ...((start ? start.battleVersion ?? 6 : ENDLESS_BATTLE_VERSION) >= WILD_IMBUE_ENDLESS_VERSION && { wildImbues: true }),
      ...((start ? start.battleVersion ?? 6 : ENDLESS_BATTLE_VERSION) >= STARTERS_APART_ENDLESS_VERSION && { startersApart: true }),
      ...((start ? start.battleVersion ?? 6 : ENDLESS_BATTLE_VERSION) >= VITAL_POWERS_ENDLESS_VERSION && { vitalPowers: true }),
      ...((start ? start.battleVersion ?? 6 : ENDLESS_BATTLE_VERSION) >= CLASS_POOL_OFFER_ENDLESS_VERSION && { classPoolOffers: true }),
      ...((start ? start.battleVersion ?? 6 : ENDLESS_BATTLE_VERSION) >= GUARD_EXPANSION_ENDLESS_VERSION && { guardExpansion: true }) },
      ...(start && { rewardRunId: start.runId, profile: start.profile, battleVersion: start.battleVersion ?? 6, draftMoves: [] }),
      ...(start?.xpCap !== undefined && { rewardXpCap: start.xpCap }) };
  }
  if (event.type !== 'act' && event.type !== 'begin') {
    if (!draft || started) return session;
    const next = endlessDraftMove(session.day, draft, event);
    return next === draft ? session : { ...session, draft: next,
      ...(event.type === 'pick' && next.cards.length > draft.cards.length && { acquisitionCue: draftPickCue(next.cards.at(-1)) }),
      ...(session.rewardRunId && { draftMoves: [...(session.draftMoves ?? []), event] }) };
  }
  if (event.type === 'begin') {
    if (started || !draft || draft.cards.length !== endlessDraftSize(draft) || pendingDraftPandora(draft) || pendingDraftPower(draft)) return session;
    const battleVersion = session.rewardRunId ? session.battleVersion ?? 6 : draft.guardExpansion ? ENDLESS_BATTLE_VERSION : draft.wildImbues ? CAPSTONE_COST_ENDLESS_VERSION : PRE_WILD_IMBUE_ENDLESS_VERSION;
    const fresh = createEndless(session.day, draft.cards, battleVersion, event.profile, draft.starter);
    const run: RunState = session.rewardRunId ? fresh : { ...fresh, localUnsignedEndless: true };
    return { ...session, run: withDraftBorrowedPowers(run, session.day, draft), actions: [], started: true,
      battleVersion, profile: event.profile };
  }
  if (!started) return session;
  const run = reduceEndless(session.run, event.action);
  if (run === session.run) return session;
  return { ...session, run, actions: [...session.actions, event.action],
    acquisitionCue: acquisitionCueOf(session.run, run, event.action, isLegendaryGain) ?? session.acquisitionCue,
    best: Math.max(session.best, endlessClearedWaves(run)) };
}

/** Offer the same one-per-run box earlier, without spending a draft pick. */
function DraftPandoraCheckpoint({ day, draft, onChoice }: {
  day: string; draft: EndlessDraft; onChoice: (choice: 'reveal' | 'continue') => void;
}) {
  const reward = draft.pandora === 'revealing' ? draftPandoraReward(day, draft) : undefined;
  return <main className="run-results results-layout">
    <header>
      <h1>{PANDORA_BOX_NAME}</h1>
      <p className="mt-2 text-sm text-ink-muted">Draft checkpoint · {draftPandoraAt(draft) - draftStarterCards(draft)} / {draftPickProgress(draft).target} picks</p>
    </header>
    {/* The art is 86% wide (shared shop sizing), so centre it in its frame. */}
    <div className="w-40" aria-hidden="true"><MysteryChest className="mx-auto" /></div>
    {/* Subtext sits in the shared fantasy panel, as wide as the buttons below. */}
    <div className="grid w-full max-w-56 gap-2">
      <p className="fantasy-float relative mb-1 px-3 py-2.5 text-center text-sm">
        <FantasyOrnament />
        An Artifact or a curse, active from Wave 1.
      </p>
      <Button variant="menuPrimary" onClick={() => onChoice('reveal')}>Open Box</Button>
    </div>
    {reward && <MysteryReveal reward={{ kind: 'dailyPower', power: reward }} onClose={() => onChoice('continue')} />}
  </main>;
}

/** A completely separate daily-seeded run and local record. */
export function EndlessView({ data, rings, onBack, onStreak }: { data: InitResponse; rings: RingProgress; onBack: () => void; onStreak?: (streak: StreakSummary) => void }) {
  const { dailyKey: day, accountId } = data;
  const key = 'villain-arc:endless:v1:' + (accountId ?? 'guest') + ':' + day;
  const [session, send] = useReducer(update, key, storageKey => restore(day, storageKey));
  const [page, setPage] = useState<Page>('menu');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [previewClass, setPreviewClass] = useState<StarterName>();
  const [profileLevel, setProfileLevel] = useState(() => progressionFromWins(data.lifetimeWins ?? 0, false, data.xpStartWins, data.bonusXp).level);
  useAcquisitionCue(session.acquisitionCue);
  const { run, actions, best, started, draft, battleVersion, profile, lastDraftNumber, rewardRunId, rewardXpCap, draftMoves } = session;
  const [banked, setBanked] = useState<{ id: string; waves: number; reward: EndlessPayout }>();
  const [syncError, setSyncError] = useState(false);
  const [syncRetry, setSyncRetry] = useState(0);
  const cleared = endlessClearedWaves(run);
  const bankedReward = banked?.id === rewardRunId ? banked?.reward : undefined;
  const latest = useRef({ actions, draftMoves });
  useEffect(() => { latest.current = { actions, draftMoves }; }, [actions, draftMoves]);
  useEffect(() => {
    // Waves keep syncing after the Gold/XP cap: the server also ranks them on the Daily Run board.
    if (!rewardRunId || !started || cleared <= 0) return;
    let active = true;
    void apiClient.saveEndlessRewards({ runId: rewardRunId, actions: latest.current.actions, draftMoves: latest.current.draftMoves ?? [] })
      .then(({ streak, ...reward }) => { onStreak?.(streak); if (active) { setSyncError(false); setBanked({ id: rewardRunId, waves: cleared, reward }); } })
      .catch(() => { if (active) setSyncError(true); });
    return () => { active = false; };
  }, [rewardRunId, started, cleared, syncRetry, onStreak]);
  const inDraft = page === 'draft' || page === 'profile';
  const draftMusic = inDraft && draft?.starter ? 'Birch Grove' :
    inDraft && previewClass ? STARTER_THEMES[previewClass] : undefined;
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  const { introMusicUrl, introMusicMuted } = useGameSettings();
  useMapAudio({ mapId: draftMusic ?? 'Home',
    active: page !== 'battle' || isRunOver(run), bossActive: false,
    musicOverride: draftMusic ? undefined : introMusicUrl,
    musicVolume: !draftMusic && introMusicMuted ? 0 : musicVolume / 100, sfxVolume: 0 });
  useEffect(() => {
    if (page !== 'draft' || !accountId) return;
    let current = true;
    apiClient.profile().then(profile => {
      if (current) setProfileLevel(progressionFromWins(profile.wins, false, profile.xpStartWins, profile.bonusXp).level);
    }).catch(() => {});
    return () => { current = false; };
  }, [page, accountId]);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify({ actions, best, started, draft, battleVersion, profile, lastDraftNumber, rewardRunId, rewardXpCap, draftMoves })); } catch { /* Play on without saving. */ }
  }, [key, actions, best, started, draft, battleVersion, profile, lastDraftNumber, rewardRunId, rewardXpCap, draftMoves]);
  const needsLastingRecycle = started && !rewardRunId && canAdoptLastingRecycle(run);
  useEffect(() => {
    if (needsLastingRecycle) send({ type: 'act', action: { type: 'lastingRecycle' } });
  }, [needsLastingRecycle]);
  const act = useCallback((action: RunAction) => send({ type: 'act', action }), []);
  const openMenu = () => setPage('menu');
  /** Read the saved build so the draft uses the actual equipped amulet. */
  async function loadEndlessProfile(): Promise<EndlessProfile> {
    const current = accountId ? await apiClient.profile() : undefined;
    return { wins: current?.wins ?? 0, xpStartWins: current?.xpStartWins,
      bonusXp: current?.bonusXp, shopRings: current?.shopRings ?? [], rings,
      edits: current?.build.character ?? localBuild(accountId).character };
  }
  /** Pin options for this draft: a reload or respec must not silently reroll a round. */
  async function startDraft() {
    if (loading) return;
    playSound('imbue', 1, 0.7);
    setLoading(true);
    setLoadError(false);
    try {
      const number = (draft?.number ?? lastDraftNumber ?? 0) + 1;
      const start = accountId ? await apiClient.startEndlessRewards(number) : undefined;
      if (start && start.day !== day) throw new Error('Daily run changed');
      const cardChoiceBonus = start ? start.cardChoiceBonus : endlessDraftCardChoiceBonus(day, await loadEndlessProfile());
      setPreviewClass(undefined);
      send({ type: 'newDraft', ...(cardChoiceBonus && { cardChoiceBonus }), ...(start && { start }) });
      setPage('draft');
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }
  /** Snapshots the same saved build used in Conquest before entering Wave 1. */
  async function begin() {
    if (loading) return;
    setLoading(true);
    setLoadError(false);
    try {
      const snapshot = rewardRunId && profile ? profile : await loadEndlessProfile();
      send({ type: 'begin', profile: snapshot });
      // The finished deck enters the run with the same chime as bringing a gift from Hell.
      playSound('hellGiftAccept');
      setPage('battle');
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }
  const finished = isRunOver(run);
  const resumable = started && !finished;
  const hasDraft = !started && draft !== null;
  const milestone = draft && pendingDraftPower(draft);
  if (page === 'profile') return <ProfileView data={data} rings={rings} onClose={() => setPage('draft')} />;
  if (page === 'draft' && draft) return <div className="endless-draft-shell relative h-full">
    {pendingDraftPandora(draft) ? <DraftPandoraCheckpoint day={day} draft={draft}
      onChoice={choice => send({ type: 'draftPandora', choice })} />
      : milestone ? <BorrowedPowerChoices key={milestone + ':' + (draft.powerRerolls?.[milestone] ?? 0)}
      caption="Power on loan from beyond. Every debt comes due."
      powers={draftBorrowedOffers(day, draft, milestone)}
      deck={{ cards: draft.cards, live: draftPowerTargets(day, draft, milestone) }}
      onPick={(index, targets) => send({ type: 'draftPower', stage: milestone, index, ...(targets && { targets }) })}
      reroll={{ left: draftRefreshesLeft(draft), onReroll: () => send({ type: 'rerollPower' }) }} /> :
      <EndlessDraftView day={day} draft={draft} loading={loading} loadError={loadError}
        pandoraArtifact={draft.pandora === 'opened' ? dailyPandoraArtifact(draftPandoraReward(day, draft)) : undefined}
        onPick={(index, size) => send({ type: 'pick', index, at: draft.cards.length, ...(size === 10 && { size }) })}
        onRefresh={() => send({ type: 'refresh' })}
        onPreviewClass={setPreviewClass}
        onBegin={() => void begin()} />}
    <EndlessDraftTools cards={draft.cards} level={profileLevel} savedBoxes={draft.pandora === 'deferred' ? 1 : 0} busy={loading} onExit={openMenu}
      onDiscard={() => setConfirmDiscard(true)} onProfile={() => setPage('profile')} />
    {confirmDiscard && <ConfirmDialog title="Discard this draft?" confirmLabel="Discard draft" cancelLabel="Keep drafting" autoFocusCancel
      onConfirm={() => {
        send({ type: 'discardDraft' });
        setConfirmDiscard(false);
        setPreviewClass(undefined);
        openMenu();
      }} onCancel={() => setConfirmDiscard(false)}>
      Your current picks will be lost. Your {dailyModeName()} best score stays.
    </ConfirmDialog>}
  </div>;
  if (page !== 'battle') return <main className="daily-landing" aria-labelledby="endless-title">
    <MenuBackButton onClick={onBack} />
    <div className="daily-landing-frame">
      <FantasyOrnament />
      <div className="daily-landing-mat">
        <figure className="daily-landing-art" aria-hidden="true">
          <img src={dailyPainting} alt="" />
          <figcaption>Villain Run</figcaption>
        </figure>
        <section className="daily-landing-plaque">
          <header>
            <span className="daily-landing-kicker">The Endless Trial</span>
            <h1 id="endless-title">{dailyModeName()}</h1>
            <p>Draft a deck. Survive as many waves as you can.</p>
          </header>
          <div className="results-stats" style={{ gridTemplateColumns: resumable || hasDraft ? 'repeat(2, minmax(0, 1fr))' : '1fr' }}>
            <StatTile label="Best today" value={best + ' cleared'} />
            {resumable && <StatTile label="Current run" value={'Wave ' + endlessWaveNumber(run)} />}
            {hasDraft && <StatTile label="Draft" value={draftPickProgress(draft).picks + ' / ' + draftPickProgress(draft).target} />}
          </div>
          <div className="results-actions">
            <Button variant="menuPrimary" disabled={loading} onClick={resumable ? () => setPage('battle') : hasDraft ? () => setPage('draft') : () => void startDraft()}>
              {resumable ? 'Resume run' : hasDraft ? 'Resume draft' : 'Draft deck'}
            </Button>
            {loadError && <p role="alert">Couldn’t load your equipment. Try again.</p>}
          </div>
        </section>
      </div>
    </div>
  </main>;
  if (!finished) return <BagDraftScope.Provider value={JSON.stringify(['endless', accountId ?? 'guest', day, rewardRunId ?? lastDraftNumber ?? 0])}>
    <VillainRunGame run={run} onAction={act} onMainMenu={openMenu} endless />
  </BagDraftScope.Provider>;
  return <main className="run-results results-layout">
    <header><h1>{dailyModeName()} results</h1><p className="results-score">{run.stats.wavesCleared.toLocaleString()} <span>waves cleared</span></p></header>
    <div className="results-stats">
      <StatTile label="Best today" value={best} />
      <StatTile label="Heroes slain" value={run.stats.heroesSlain} />
    </div>
    {bankedReward && <p role="status">Kept {bankedReward.gold} Gold and {bankedReward.xp} XP.</p>}
    {rewardRunId && cleared > 0 && (banked?.id !== rewardRunId || banked.waves < cleared) &&
      (syncError ? <Button variant="menu" onClick={() => { setSyncError(false); setSyncRetry(count => count + 1); }}>Retry saving rewards</Button> : <p role="status">Saving your rewards…</p>)}
    <div className="results-actions">
      <Button variant="menuPrimary" disabled={!!rewardRunId && cleared > 0 && (banked?.id !== rewardRunId || banked.waves < cleared)} onClick={startDraft}>Draft again</Button>
      <Button variant="menu" onClick={openMenu}>{dailyModeName()} menu</Button>
    </div>
    {data.username && bankedReward && <CommentScoreButton board="dailyRun" />}
  </main>;
}
