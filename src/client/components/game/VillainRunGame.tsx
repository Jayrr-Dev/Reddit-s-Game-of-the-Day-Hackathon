// ===================================================================
// VILLAIN RUN GAME
// Picks the view for the run's current phase. Every view reports player
// input as a RunAction; this component never changes game state itself.
// ===================================================================

import { runCurioArtifacts } from '../../../shared/game/storyCurioArtifacts';
import { runTomesLeft } from '../../../shared/game/runTomes';
import { BATTLE_TRIAL_NAMES } from '../../../shared/constants/battleTrials';
import { isAmbushFight, rewardRerollsLeft, runReducer, sinCurioGold } from '../../../shared/game/run';
import { HELL_RELICS_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { bossArenaOf, secretBossArenaOf } from '../../content/bossArenas';
import { playBattleStart, playSound } from '../../lib/gameAudio';
import { createBattleMusicContinuity } from '../../lib/mapAudio';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { traitPointsAvailable, xpToNextLevel, type CharacterState } from '../../../shared/game/character';
import { skillPointsLeft } from '../../../shared/game/skills';
import { Button } from '../ui/Button';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import '../ui/fantasyFrame.css';
import { regionIndexOf } from '../../../shared/game/kingdom';
import { chosenRegion, regionChoices, regionOfRun } from '../../../shared/game/regionRoutes';
import { PANDORA_CURSE_BOUNTY, pandoraRunCopy } from '../../../shared/game/pandora';
import { localRunGoldSeed } from '../../../shared/game/run';
import { appleAtVictory, goldRewardFor } from '../../../shared/game/gold';
import { BATTLE_DROPS_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { latestVictoryDrop } from '../../../shared/game/battleJewelry';
import { activeRunQuestlines } from '../../../shared/game/activeRunQuestlines';
import { BattleCharacterSheet } from './BattleCharacterSheet';
import {
  computeScore,
  optionsFor,
  type RunAction,
  type RunState,
} from '../../../shared/game/run';
import { AbandonRun } from './combat/AbandonRun';
import { DeathScreen } from './DeathScreen';
import { CombatView } from './CombatView';
import { GraveView } from './GraveView';
import { OfferView } from './OfferView';
import { routeLocation } from './routeLocation';
import { GreedBargain } from './GreedBargain';
import { SinCurio } from './SinCurio';
import { CapacityQuestScene, ShrineVisitScene } from './CapacityQuestScene';
import { capacityQuestVisit } from '../../../shared/game/capacityQuests';
import { shrineChoiceVisit, SHRINE_DAMAGE_BONUS } from '../../../shared/game/shrineBlessing';
import { EventGainOverlay, EventNoticeOverlay } from './EventGainOverlay';
import { vaultKeyJustFound } from '../../../shared/game/vaultCaches';
import { EnvyQuestScene } from './EnvyQuestScene';
import { envyQuestVisit } from '../../../shared/game/envyQuest';
import { RedTrailScene } from './RedTrailScene';
import { redTrailVisit } from '../../../shared/game/redTrail';
import { getCard } from '../../../shared/game/cards';
import { ConquestMap } from './ConquestPrelude';
import { MAP_IMAGES, mapIndexOf } from './combat/Backdrop';
import { AreaCamp } from './AreaCamp';
import { mapBackStep, type MapLevel } from './mapBack';
import { RestSite } from './RestSite';
import { useExplorationFade } from './useExplorationFade';
import { WorldAtlas } from './WorldAtlas';
import { ATLAS_REGIONS } from './AtlasRegions';
import { WorldMapExitDialog } from './WorldMapExitDialog';
import { RunHud } from './RunHud';
import { GoldAmount } from './GoldAmount';
import { battleTierName, isLastRegion, MAP_VISITS_CONQUEST_VERSION, PURGATORY_ARENA_TITLE } from '../../../shared/game/conquestAreas';
import { storyFightTier } from '../../../shared/game/mapVisits';
import { endlessClearedWaves, endlessWaveNumber } from '../../../shared/game/endless';
import { battleRewardMultiplier } from '../../../shared/game/battleTiers';
import { XP_PER_VICTORY } from '../../../shared/game/rules';
import { BattleRespite } from './BattleRespite';
import { isBoss } from '../../content/heroLooks';
import { deathHandoffMs } from '../../hooks/useFallenHeroes';
import { useProgressiveImage } from '../../hooks/useProgressiveImage';
import herGraveArt from '../../assets/terrain/event-her-grave.webp';
import darkAltarArt from '../../assets/terrain/event-dark-altar.webp';

// --- TYPES ---
export type VillainRunGameProps = {
  endless?: boolean | undefined;
  run: RunState;
  runId?: string | undefined;
  onAction: (action: RunAction) => void;
  onMainMenu?: (() => void) | undefined;
};

// --- AUDIO AND PACING ---
// The victory clip is 3.32 s. Let it finish before an earned level-up cue.
const LEVEL_UP_AFTER_VICTORY_MS = 3350;

// --- SUBCOMPONENTS ---
/** The body for the current phase. */
// --- FIGHT ARENA ---
/** The boss stage a fight plays on, or undefined when it uses its area's own map art. */
function fightArenaOf(run: RunState, endless: boolean | undefined) {
  const area = run.area;
  const battle = area?.battles[area.battle];
  if (area?.curioAmbush?.duel === 'kemor') return bossArenaOf(['kemor']);
  if (isAmbushFight(area)) return undefined;
  if (endless && battle) return bossArenaOf(battle.waves.at(-1)?.heroIds ?? []);
  if (area?.site.dragon) return bossArenaOf([area.site.dragon]);
  const isNewCampaign = (run.conquestVersion ?? 0) >= 4;
  const guardian = battle?.finish === 'region-boss' || battle?.finish === 'location-boss' || battle?.finish === 'secret-boss';
  const guardianArena = isNewCampaign && battle?.finish === 'secret-boss' && area?.site.secretBoss
    ? secretBossArenaOf(area.site.secretBoss) : isNewCampaign && guardian ? bossArenaOf(battle?.waves.at(-1)?.heroIds ?? []) : undefined;
  return guardianArena ?? (battle?.waves.some(part => part.heroIds.includes('archangelMikhael')) ? bossArenaOf(['archangelMikhael']) : undefined);
}

const PhaseBody = ({ run, runId, onAction, onMainMenu, endless, mapToolbar, respiteActive }: VillainRunGameProps & { mapToolbar?: HTMLElement | null; respiteActive?: boolean }) => {
  const { phase } = run;
  const [envyReveal, setEnvyReveal] = useState(false);
  const [blessingReceipt, setBlessingReceipt] = useState(false);
  const [redTrailReveal, setRedTrailReveal] = useState(false);
  const musicContinuity = useMemo(() => createBattleMusicContinuity(), [run.attempt, run.stop, run.area?.battle]);

  const visit = redTrailVisit(run);
  if (visit || (redTrailReveal && run.redTrail?.key && (phase.kind === 'rest-site' || phase.kind === 'sin-curio'))) {
    return <RedTrailScene visit={visit} revealed={!visit} service={phase.kind === 'rest-site' ? 'inn' : 'shop'}
      onChoose={accept => {
        if (!visit) return setRedTrailReveal(false);
        if (accept && visit.kind === 'turnIn') setRedTrailReveal(true);
        onAction({ type: 'redTrailVisit', accept });
      }} />;
  }
  const envyVisit = envyQuestVisit(run);
  if (envyVisit || (envyReveal && run.envyQuest?.completed && (phase.kind === 'rest-site' || phase.kind === 'sin-curio'))) {
    return <EnvyQuestScene stage={envyVisit?.kind ?? 'reward'}
      onChoose={accept => {
        if (!envyVisit) return setEnvyReveal(false);
        if (accept && envyVisit.kind === 'turnIn') setEnvyReveal(true);
        onAction({ type: 'envyQuestVisit', accept });
      }} />;
  }
  if (blessingReceipt || shrineChoiceVisit(run)) return <ShrineVisitScene
    {...(blessingReceipt && { onContinue: () => setBlessingReceipt(false) })}
    onChoose={choice => {
      if (choice === 'bless') setBlessingReceipt(true);
      onAction({ type: 'shrineChoice', choice });
    }}/>;
  const capacityQuest = capacityQuestVisit(run);
  if (capacityQuest) return <CapacityQuestScene quest={capacityQuest} onChoose={accept => onAction({ type: 'capacityQuest', accept })} />;
  switch (phase.kind) {
    case 'sin-curio':
      return <SinCurio run={run} onAction={onAction} />;
    case 'greed-bargain':
      return <GreedBargain run={run} onAction={onAction} />;
    case 'route':
      return <ConquestMap key={run.stop} runControls={onMainMenu ? { run, onAction, onMainMenu } : undefined} stop={run.stop} region={regionOfRun(run)} route={chosenRegion(run)} options={phase.options} worldSeed={run.dailyKey} atlasOptions={at => optionsFor(run, at)} onChoose={(option, approach) => onAction({ type: 'chooseStop', option, ...(approach !== undefined && { approach }) })} />;
    case 'combat': {
      const area = run.area;
      const battle = area?.battles[area.battle];
      const wave = area ? battle?.waves[area.wave] : undefined;
      const regionTitle = 'Wave ' + run.stop + ' · ' + regionOfRun(run);
      const storyResets = (run.conquestVersion ?? 0) >= MAP_VISITS_CONQUEST_VERSION && battle?.finish === 'elite' && area?.site.kind !== 'secret';
      const battleTitle = area && battle ? ((storyResets ? storyFightTier(battle.waves.length) : battleTierName(battle.waves.length)) ?? 'Battle ' + (area.battle + 1) + '/' + area.battles.length)
        + ' · Wave ' + (area.wave + 1) + '/' + battle.waves.length : regionTitle;
      const mapIndex = area ? mapIndexOf(area.site.map)
        : routeLocation(run.stop, phase.stop.optionIndex ?? 0, phase.stop.kind, chosenRegion(run)).terrain;
      const kemorDuel = area?.curioAmbush?.duel === 'kemor';
      const arena = fightArenaOf(run, endless);
      return (
        <CombatView
          key={run.stop + ':' + (area?.battle ?? 0) + (storyResets ? ':' + (area?.wave ?? 0) : '')}
          musicContinuity={musicContinuity}
          combat={phase.combat}
          formationKey={area ? [run.stop, area.battle, area.waveBase ?? 0, area.wave].join(':') : undefined}
          reinforcementWave={!!area && (area.wave > 0 || (area.waveBase ?? 0) > 0)}
          hasFollowingWave={!!(battle && area && area.wave + 1 < battle.waves.length)}
          waveLabel={battle && area ? 'Wave ' + (area.wave + 1) + '/' + battle.waves.length : undefined}
          wavePending={area?.wavePending === true || !!area?.respite}
          artifacts={run.artifacts}
          curioArtifacts={runCurioArtifacts(run)}
          standaloneArtifacts={(run.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION}
          character={run.character} runTomes={runTomesLeft(run)}
          runQuests={activeRunQuestlines(run)} runStats={run.stats}
          deck={run.deck}
          terrainIndex={mapIndex}
          {...(isAmbushFight(area) && { ambushRegion: regionIndexOf(run.stop) })}
          {...(respiteActive && { respiteActive: true })}
          {...(area && { trainingArenaOverride: arena ?? null })}
          {...(area && { campaignLocation: kemorDuel ? 'Eclipse Basin' : area.site.kind === 'capital' && isLastRegion(run.stop) ? PURGATORY_ARENA_TITLE : area.site.name })}
          where={kemorDuel ? 'The Gate Beneath Noon' : phase.combat.surviveUntilTurn !== undefined ? 'Sun Trial · Survive ' + Math.max(0, phase.combat.surviveUntilTurn - phase.combat.turn) + ' more turns' : endless ? 'Daily Run · Wave ' + endlessWaveNumber(run) : wave && area?.wave !== 0 ? battleTitle + ' · ' + wave.name : battleTitle}
          score={endless ? endlessClearedWaves(run) : computeScore(run.stats)}
          runGold={endless ? undefined : sinCurioGold(run)}
          {...(endless && { scoreUnit: 'cleared' })}
          onAction={onAction}
          pauseActions={
            <>
              {endless && onMainMenu && <Button variant="menu" onClick={onMainMenu}>Daily Run menu</Button>}
              <AbandonRun onConfirm={() => onAction({ type: 'abandon' })} />
            </>
          }
        />
      );
    }
    case 'rest-site':
      return <RestSite key={run.stop + ':' + run.area?.battle + ':' + (phase.resume?.visited?.at(-1) ?? 'boss')} run={run} onAction={onAction} />;
    case 'area-camp':
      return <AreaCamp run={run} onAction={onAction} mapToolbar={mapToolbar} />;
    case 'reward': {
      const goldSeed = runId ?? ((run.conquestVersion ?? 0) >= 5 ? localRunGoldSeed(run) : undefined);
      const legacyApple = runId && phase.source && (run.conquestVersion ?? 0) < BATTLE_DROPS_CONQUEST_VERSION
        ? appleAtVictory(runId, run.stop, phase.source, run.area?.battle) : undefined;
      return (
        <OfferView
          title={phase.trial ? BATTLE_TRIAL_NAMES[phase.trial] + ' spoils' : 'Spoils of war'}
          questReward={phase.foundCards?.includes('sinWrathLegendary') ? 'sinWrathLegendary' : undefined}
          foundDrop={runId && phase.source ? (run.conquestVersion ?? 0) >= BATTLE_DROPS_CONQUEST_VERSION
            ? latestVictoryDrop(runId, run.goldVictories)
            : legacyApple ? { item: legacyApple } : undefined
            : undefined}
          goldReward={phase.goldEarned ?? (goldSeed && phase.source ? goldRewardFor(goldSeed, run.stop, phase.source, run.pandoraEffect, run.area?.battle, run.goldVictories.at(-1)?.waves, run.goldVictories.at(-1)?.pushes, run.goldVictories.at(-1)?.bossGoldPenalty, run.goldVictories.at(-1)?.artifactGoldPercent, run.goldVictories.at(-1)?.worldCurseGoldPercent) : undefined)}
          xpReward={run.goldVictories.at(-1)?.waves ? XP_PER_VICTORY * battleRewardMultiplier(run.goldVictories.at(-1)?.waves) : undefined}
          rerolls={rewardRerollsLeft(phase)}
          subtitle={phase.bossCardRarity && phase.offers.every(id => getCard(id).rarity === phase.bossCardRarity)
            ? `Choose one ${phase.bossCardRarity === 'legendary' ? 'Legendary' : 'Epic'} card for your deck.`
            : phase.secretAftermath ?? (phase.foundCards?.length || phase.bonusImbue
            ? 'Found: ' + [...(phase.foundCards ?? []), ...(phase.bonusImbue ? [phase.bonusImbue] : [])].map(id => getCard(id).name).join(', ') + '. Choose one more card.'
            : 'Add one card to your deck.') }
          unlockedRingSlot={run.storyRingUnlocked}
          bossLoot={phase.bossLoot}
          offers={phase.offers}
          onAction={onAction}
        />
      );
    }
    case 'altar':
      return (
        <OfferView
          title="The Dark Altar"
          subtitle="Power, for a price you already paid."
          offers={phase.offers}
          onAction={onAction}
        />
      );
    case 'grave':
      return <GraveView character={run.character} maxHp={run.maxHp} onAction={onAction} />;
    case 'sealing':
    case 'conquered':
    case 'fallen':
      return null;
  }
};

/** The final fight stays visible behind the defeat overlay. */
export const StoryDefeat = ({ run, onContinue }: { run: RunState; onContinue: () => void }) => {
  if (run.phase.kind !== 'fallen' || !run.phase.battlefield) return null;
  const lastFight: RunState = { ...run, phase: { ...run.phase.battlefield, kind: 'combat' } };
  return <div className="relative h-full w-full overflow-hidden">
    <div className="h-full" inert><PhaseBody run={lastFight} onAction={() => {}} /></div>
    <DeathScreen onContinue={onContinue} buttonLabel="View results" />
  </div>;
};

/** A level-up summary keeps the new level, unspent points, and next goal together. */
function LevelUpDialog({ character, levels, onClose, onOpenCharacter }: {
  character: CharacterState; levels: number; onClose: () => void; onOpenCharacter: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const xpGoal = xpToNextLevel(character.level, character.legacyProgression, character.scaledExperience);
  const earnedTraits = traitPointsAvailable(character) -
    traitPointsAvailable({ ...character, level: character.level - levels });
  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => { if (node?.open) node.close(); };
  }, []);
  return <dialog ref={dialog} className="level-up-dialog fantasy-float" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <FantasyOrnament />
    <p className="level-up-kicker">Level up!</p>
    <h2 id={titleId}>Level {character.level}</h2>
    <dl className="level-up-points">
      <div><dt>Trait points</dt><dd><strong>+{earnedTraits}</strong> earned <span>{traitPointsAvailable(character)} available</span></dd></div>
      <div><dt>Skill points</dt><dd><strong>+{levels}</strong> earned <span>{skillPointsLeft(character)} available</span></dd></div>
    </dl>
    {xpGoal > 0 ? <div className="level-up-xp">
      <p>{xpGoal - character.xp} XP to level {character.level + 1}</p>
      <progress aria-label={'XP toward level ' + (character.level + 1)} value={character.xp} max={xpGoal} />
      <small>{character.xp} / {xpGoal} XP</small>
    </div> : <p className="level-up-kicker">Max level reached</p>}
    <footer>
      <Button variant="menu" onClick={onOpenCharacter}>Character Sheet</Button>
      <Button variant="menuPrimary" onClick={onClose}>Continue</Button>
    </footer>
  </dialog>;
}

// --- COMPONENT ---
/**
 * Fills the post exactly (no page scroll inside the feed). Combat owns
 * the whole box; the other phases get the run HUD on top.
 */
export const VillainRunGame = ({ run, runId, onAction, onMainMenu, endless }: VillainRunGameProps) => {
  const explorationFade = useExplorationFade();
  const [showCharacter, setShowCharacter] = useState<'deck' | 'profile' | 'traits' | false>(false);
  const [shrineGain, setShrineGain] = useState(0);
  const [openAtlas, setOpenAtlas] = useState<'world'|'region'>();
  const [areaPreview, setAreaPreview] = useState<{ name: string; back: () => void }>();
  const [previewRegion, setPreviewRegion] = useState<number>();
  const closeAtlas = () => { setOpenAtlas(undefined); setAreaPreview(undefined); setPreviewRegion(undefined); };
  const openWorld = () => { setAreaPreview(undefined); setPreviewRegion(undefined); setOpenAtlas('world'); };
  const openCurrentRegion = () => { areaPreview?.back(); setPreviewRegion(undefined); setOpenAtlas('region'); };
  const openRegionPreview = (region: number) => { setAreaPreview(undefined); setPreviewRegion(region); setOpenAtlas('region'); };
  const [confirmWorldExit, setConfirmWorldExit] = useState(false);
  const worldBack = () => onMainMenu ? setConfirmWorldExit(true) : closeAtlas();
  // MAP BACK ARROW: levels and labels come from mapBackStep; this only maps each target to this screen's state.
  const mapLevel: MapLevel = openAtlas === 'world' ? 'world' : openAtlas === 'region' && !areaPreview ? 'region' : 'area';
  const mapBackTarget = mapBackStep(mapLevel);
  const mapBack = mapBackTarget.to === 'main-menu' && !onMainMenu ? { onBack: closeAtlas, label: 'Back to area' }
    : { label: mapBackTarget.label, onBack: { region: areaPreview?.back ?? (() => setOpenAtlas('region')), world: openWorld, 'main-menu': worldBack }[mapBackTarget.to] };
  const [mapToolbar, setMapToolbar] = useState<HTMLSpanElement | null>(null);
  const [dismissedLevel, setDismissedLevel] = useState<string>();
  const levelKey = (runId ?? run.dailyKey) + ':' + run.attempt + ':' + run.stop + ':' + run.character.level;
  const lastPhase = useRef(run.phase.kind);
  // VAULT KEY NOTICE: rolled main-path Curios count the key silently, so announce the step that completes it.
  const lastRun = useRef(run);
  const [vaultKeyNotice, setVaultKeyNotice] = useState(0);
  useEffect(() => {
    if (vaultKeyJustFound(lastRun.current, run)) setVaultKeyNotice(previous => previous + 1);
    lastRun.current = run;
  }, [run]);
  const vaultKeyOverlay = vaultKeyNotice > 0 && <EventNoticeOverlay key={vaultKeyNotice} label="Vault Key acquired"/>;
  const leveledAtReward = run.phase.kind === 'reward' && run.phase.leveledUp;
  // AUTO WAVE HANDOFF: a cleared field brings the next wave in on its own, whether it fell
  // mid-turn or during End Turn. nextBattleWave closes an unfinished turn exactly as End Turn would.
  const wavePending = run.phase.kind === 'combat' && run.area?.wavePending === true;
  const nextWaveAction = useRef(onAction);
  useLayoutEffect(() => { nextWaveAction.current = onAction; }, [onAction]);
  const bossJustFell = run.phase.kind === 'combat' && run.phase.combat.fallen.some(isBoss);
  const respite = run.phase.kind === 'combat' && !!run.area?.respite;
  const handoffKey = wavePending || respite ? run.stop + ':' + run.area?.battle + ':' + run.area?.wave : null;
  const [readyRespite, setReadyRespite] = useState<string | null>(null);
  const showRespite = respite && readyRespite === handoffKey;
  useEffect(() => {
    if (handoffKey === null) return;
    const timer = window.setTimeout(() => {
      if (respite) setReadyRespite(handoffKey);
      else nextWaveAction.current({ type: 'nextBattleWave' });
    }, deathHandoffMs(bossJustFell));
    return () => window.clearTimeout(timer);
  }, [handoffKey, bossJustFell, respite]);

  useEffect(() => {
    const previousPhase = lastPhase.current;
    lastPhase.current = run.phase.kind;
    if (previousPhase === run.phase.kind) return;
    if (previousPhase === 'combat' && run.phase.kind === 'reward') {
      playSound('victory', 1, .94);
      if (leveledAtReward) {
        const timer = window.setTimeout(() => playSound('heroLevelUp'), LEVEL_UP_AFTER_VICTORY_MS);
        return () => window.clearTimeout(timer);
      }
    }
    // A fight starting from the map draws a sword, a boss fight sounds its own fanfare
    // (later waves stay in combat, so they don't replay it).
    if (run.phase.kind === 'combat') playBattleStart(run.phase.combat.heroes.some(isBoss));
    if (run.phase.kind === 'altar') playSound('curse', .7, .6);
    if (run.phase.kind === 'grave') playSound('grave', .62, .6);
  }, [run.phase.kind, leveledAtReward]);

  const index = regionIndexOf(run.stop);
  const map = regionChoices(index, run.conquestVersion)[chosenRegion(run) ?? 0].map;
  const atlasImage = (run.conquestVersion ?? 0) >= 4 ? MAP_IMAGES[mapIndexOf(map)] : undefined;
  const regionArt = useProgressiveImage(atlasImage ?? MAP_IMAGES[index % MAP_IMAGES.length] ?? '');
  const eventArt = run.phase.kind === 'grave' ? herGraveArt : run.phase.kind === 'altar' ? darkAltarArt : undefined;
  const landscape = useProgressiveImage(eventArt ?? '');
  const rewardMap = run.area ? MAP_IMAGES[mapIndexOf(run.area?.site.map)] : undefined;
  // Spoils sit on the stage the fight was fought on: a boss arena, else the area's own map art.
  const spoilsArt = run.phase.kind === 'reward' ? fightArenaOf(run, endless)?.image ?? rewardMap ?? regionArt.src : undefined;

  function actWithExplorationFade(action: RunAction) {
    if (explorationFade.busy) return;
    if (action.type === 'shrineChoice' && action.choice === 'bless' && shrineChoiceVisit(run)) {
      setShrineGain(previous => previous + 1);
    }
    if ((action.type === 'restSite' || action.type === 'areaCamp') && action.choice === 'explore') {
      // Preview the deterministic action locally; only commit/log it once, under black.
      const next = runReducer(run, action);
      const found = next !== run && (next.phase.kind === 'combat' || next.phase.kind === 'sin-curio'
        || (next.phase.kind === 'area-camp' && !!(next.phase.event || next.phase.storyCurio || next.phase.matchGirlScene || next.phase.shinigamiScene || next.phase.curioDraft))
        || (next.phase.kind === 'rest-site' && (!!next.phase.questApproach || (!!next.phase.outcome && next.phase.outcome.title !== 'Nothing found'))));
      if (found) { explorationFade.play(() => onAction(action)); return; }
    }
    onAction(action);
  }

  if (run.phase.kind === 'combat')
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="h-full" inert={showRespite || explorationFade.busy}>
          <PhaseBody run={run} runId={runId} onAction={onAction} onMainMenu={onMainMenu} endless={endless} respiteActive={showRespite} />
        </div>
        {showRespite && <div className="absolute inset-0 z-[90]">
          <BattleRespite run={run} endless={!!endless} onAction={onAction} onExit={onMainMenu} />
        </div>}
        {explorationFade.curtain}
        {vaultKeyOverlay}
      </div>
    );
  return (
    <div className="run-board relative flex h-full w-full flex-col overflow-hidden" style={run.phase.kind === 'reward' ? undefined
      : eventArt ? { backgroundImage: `linear-gradient(90deg, #140d0926, #140d0990 45%, #140d09b5), url("${landscape.src}")`, backgroundPosition: '30% center' }
      : { backgroundImage: `linear-gradient(#140e0bbc, #140d09e8), url("${regionArt.src}")` }}>
      {shrineGain > 0 && <EventGainOverlay key={shrineGain} kind="damage" amount={SHRINE_DAMAGE_BONUS}/>}
      {vaultKeyOverlay}
      {spoilsArt && <div className="spoils-stage-background" aria-hidden="true"><img src={spoilsArt} alt="" /></div>}
      {run.phase.kind !== 'route' && <RunHud inert={explorationFade.busy} run={run} onOpenCharacter={() => setShowCharacter('deck')} onOpenProfile={() => setShowCharacter('profile')}
        {...(run.phase.kind === 'area-camp' && {
          location: openAtlas === 'world' ? 'World map' : openAtlas === 'region' ? areaPreview?.name ?? (previewRegion === undefined ? undefined : ATLAS_REGIONS[previewRegion]?.name) ?? regionOfRun(run) : undefined,
          onMainMenu, onOpenWorldMap: openWorld,
          onOpenRegionMap: openCurrentRegion,
          onMapBack: mapBack.onBack, mapBackLabel: mapBack.label,
          mapToolsRef: setMapToolbar,
        })}
        {...(endless && onMainMenu && { onReturnFromEndless: onMainMenu })} />}
      <div className="run-map-content">
      <main inert={!!openAtlas || explorationFade.busy} data-route-board={run.phase.kind === 'route' || undefined} className={['area-camp','rest-site','sin-curio','greed-bargain'].includes(run.phase.kind)
        ? 'flex min-h-0 flex-1' : 'flex min-h-0 flex-1 flex-col items-center justify-center-safe overflow-y-auto p-3'}>
        {run.pandoraEffect && run.stop === 1 && run.phase.kind === 'route' && (
          <p className="mb-2 text-center text-xs text-ink"><strong>{pandoraRunCopy(run.pandoraEffect).title}:</strong> {pandoraRunCopy(run.pandoraEffect).detail.replace('your next conquest', 'this conquest')} This run is unranked.</p>
        )}
        {run.pandoraEffect === 'half-life' && run.phase.kind === 'reward' && run.goldVictories.length === 1 && (
          <p className="mb-2 flex items-center justify-center gap-1 text-xs text-accent">Curse cleared: <GoldAmount amount={PANDORA_CURSE_BOUNTY} gained/></p>
        )}
        <PhaseBody run={run} runId={runId} onAction={actWithExplorationFade} onMainMenu={onMainMenu} mapToolbar={openAtlas ? null : mapToolbar} />
      </main>
      {openAtlas && <div className="run-world-overlay" onKeyDown={event => {
        if (event.key === 'Escape' && !event.defaultPrevented) closeAtlas();
      }}>
        {openAtlas === 'world' ? <WorldAtlas current={index} conquestVersion={run.conquestVersion} showBack={false} onBack={worldBack} onEnterCurrent={openCurrentRegion} onPreviewRegion={openRegionPreview} /> : <>
          <ConquestMap key={previewRegion ?? 'current'} readOnly previewRegion={previewRegion} previewToolbar={mapToolbar} onPreviewArea={setAreaPreview} runControls={onMainMenu ? { run, onAction, onMainMenu } : undefined} stop={run.stop} region={regionOfRun(run)} route={chosenRegion(run)} worldSeed={run.dailyKey}
            options={optionsFor(run,run.stop)} atlasOptions={at => optionsFor(run,at)} onChoose={() => {}} />
        </>}
      </div>}
      </div>
      {explorationFade.curtain}
      {confirmWorldExit && onMainMenu && <WorldMapExitDialog onCancel={() => setConfirmWorldExit(false)} onExit={onMainMenu} />}
      {run.phase.kind === 'reward' && leveledAtReward && dismissedLevel !== levelKey && !showCharacter && (
        <LevelUpDialog key={levelKey} character={run.character} levels={run.phase.levelsGained ?? 1}
          onClose={() => setDismissedLevel(levelKey)}
          onOpenCharacter={() => { setDismissedLevel(levelKey); setShowCharacter('traits'); }} />
      )}
      {showCharacter && (
        <BattleCharacterSheet initialPage={showCharacter} runTomes={runTomesLeft(run)} runQuests={activeRunQuestlines(run)} runStats={run.stats} deck={run.deck} artifacts={run.artifacts} curioArtifacts={runCurioArtifacts(run)} standaloneArtifacts={(run.conquestVersion ?? 0) >= HELL_RELICS_CONQUEST_VERSION} vitals={{ hp: run.hp, maxHp: run.maxHp }} character={run.character} onAction={onAction} onClose={() => setShowCharacter(false)} />
      )}
    </div>
  );
};
