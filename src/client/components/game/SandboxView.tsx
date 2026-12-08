import { combatantBonuses } from '../../../shared/game/combatant';
// --- ILLUSION TRAINING ---
import { useEffect, useState, type ReactNode } from 'react';
import { useGameSettings, type TrainingSettings } from '../../hooks/useGameSettings';
import { useSandbox } from '../../hooks/useSandbox';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { IconButton } from '../ui/IconButton';
import { DeathScreen } from './DeathScreen';
import { CombatView } from './CombatView';
import { BattleCharacterSheet } from './BattleCharacterSheet';
import { MAP_IMAGES, MAP_NAMES, mapIndexOf, PRACTICE_TERRAIN_START } from './combat/Backdrop';
import { SettingsDialog } from './menu/SettingsDialog';
import { bossArenaOf, cityBossArenaOf, secretBossArenaOf, type BossArena } from '../../content/bossArenas';
import type { HeroId } from '../../../shared/game/heroes';
import type { UnitCampaignPreview } from '../../../shared/game/campaignUnitPreview';
import type { SandboxScenario } from '../../../shared/game/sandbox';
import { ScenarioPicker, TrainingDeckDialog } from './ScenarioPicker';
import { useThemePreview } from '../../hooks/useThemePreview';
import { useProgressiveImage } from '../../hooks/useProgressiveImage';
import { useUnlocks } from '../../hooks/useUnlocks';
import { canRollDummies } from '../../../shared/game/sandbox';
import { DEFAULT_ALOFT_HEIGHT } from '../../../shared/game/battlefield';
import { dummyHeroes, isMapUnlocked, type UnlockAccess } from '../../../shared/game/unlocks';

// --- PRACTICE TERRAIN ---
/**
 * The backdrop a fight uses when no map is picked: it cycles every map
 * from the elven forest for admins, and only visited maps for everyone
 * else (the first map before any run).
 */
const practiceTerrain = (access: UnlockAccess, round: number): number => {
  if (access === null) return (PRACTICE_TERRAIN_START + round) % MAP_NAMES.length;
  const visited = MAP_NAMES.flatMap((name, index) => (isMapUnlocked(access, name) ? [index] : []));
  return visited.length > 0 ? visited[round % visited.length] ?? 0 : 0;
};

/** Setup uses the same settings as the combat pause menu. */
const SetupSettings = ({ training }: { training: TrainingSettings | undefined }) => {
  const { controls } = useGameSettings(false, training);
  return <SettingsDialog className="self-center">{controls}</SettingsDialog>;
};

export type AtlasTrainingVisit = {
  name: string;
  map: string;
  heroes: readonly HeroId[];
  bossArena: boolean;
  citySiteName?: string;
  cityBossId?: HeroId;
};

/** Opens configuration or starts an isolated atlas visit for the admin. */
export const SandboxView = ({ onExit, atlasVisit, onVisitCleared }: { onExit: () => void; atlasVisit?: AtlasTrainingVisit; onVisitCleared?: () => void }) => {
  const access = useUnlocks();
  const canRandomFight = canRollDummies(dummyHeroes(access));
  const {
    combat, pendingHorde, character, round, retry, leaveFight, retries, deckId, deck, activeCustomId,
    customDecks, saveCustomDeck, pickCustomDeck, act, respec, reshuffle, summon, pickDeck, grantCard, immortal, setImmortal, infiniteEnergy, setInfiniteEnergy,
    setAloftHeight,
  } = useSandbox(access);
  const visit = access === null ? atlasVisit : undefined;
  const trainingSettings: TrainingSettings | undefined = access === null || (combat && !visit) ? {
    ...(access === null && {
      immortal: { checked: immortal, onChange: setImmortal },
      infiniteEnergy: { checked: infiniteEnergy, onChange: setInfiniteEnergy },
    }),
    ...(combat && !visit && {
      aloftHeight: { value: combat.unifiedAloftHeight ?? DEFAULT_ALOFT_HEIGHT, disabled: !!pendingHorde, onChange: setAloftHeight },
    }),
  } : undefined;
  const [selectedMap, setSelectedMap] = useState<number | null>(() => {
    const index = visit ? mapIndexOf(visit.map) : -1;
    return index >= 0 ? index : null;
  });
  const [encounterMap, setEncounterMap] = useState<number>();
  const [arenaOverride, setArenaOverride] = useState<BossArena | null | undefined>(
    () => visit?.citySiteName ? cityBossArenaOf({ name: visit.citySiteName, ...(visit.cityBossId && { cityBoss: visit.cityBossId }) }) ?? null
      : visit?.bossArena ? bossArenaOf(visit.heroes) ?? null : visit ? null : undefined,
  );
  useEffect(() => { if (visit) summon(visit.heroes, visit.bossArena); }, [visit, summon]);
  const clearedVisit = !!visit && !!combat && combat.player.hp > 0 && (pendingHorde !== null || combat.heroes.length === 0 && combat.slain > 0);
  useEffect(() => { if (clearedVisit) onVisitCleared?.(); }, [clearedVisit, onVisitCleared]);
  const [isConfirmingExit, setIsConfirmingExit] = useState(false);
  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const arena = arenaOverride !== undefined ? arenaOverride ?? undefined : combat ? bossArenaOf(combat.heroes.map(unit => unit.heroId), combat.fallen.map(unit => unit.heroId)) : undefined;
  const terrainIndex = selectedMap ?? practiceTerrain(access, round);
  const themePreview = useThemePreview(MAP_NAMES[terrainIndex] ?? '');
  const headerArt = useProgressiveImage(arena?.image ?? MAP_IMAGES[terrainIndex] ?? '');
  /** Runs a menu action after silencing any theme preview, so fight music takes over. */
  const thenStopPreview = <A extends unknown[]>(action: (...args: A) => void) => (...args: A) => { themePreview.stop(); action(...args); };

  const trainingMenu = (settings: ReactNode) => (
    <section role="dialog" aria-modal="true" aria-label="Illusion Training" className="training-menu">
      <ScenarioPicker
        renderHeader={openDeck => (
          <header
            className="training-header"
            style={{ backgroundImage: 'linear-gradient(90deg, #21150e 8%, #21150e70), url("' + headerArt.src + '")' }}
          >
            <IconButton icon="back" label="Back to menu" onClick={thenStopPreview(onExit)} />
            <div className="min-w-0 mr-auto">
              <h2>Illusion Training</h2>
              <span>{arena?.name ?? MAP_NAMES[terrainIndex]}</span>
            </div>
            {/* Banner actions sit on the image so the picker keeps the vertical space. */}
            <div className="training-actions">
              <Button variant="menu" onClick={openDeck}>Custom deck</Button>
              <div className="flex items-center gap-1">
                <IconButton icon="breastplate" label="Profile" className="relative menu-icon-hint" aria-haspopup="dialog"
                  onClick={() => setIsProfileOpen(true)} />
                {settings}
              </div>
            </div>
          </header>
        )}
        terrainIndex={terrainIndex}
        access={access}
        onPickMap={thenStopPreview((index: number) => { setSelectedMap(index); setArenaOverride(null); })}
        activeArena={arena}
        onPickArena={thenStopPreview(setArenaOverride)}
        deckId={deckId}
        customDecks={customDecks}
        activeCustomId={activeCustomId}
        onPickCustom={pickCustomDeck}
        onSaveCustom={saveCustomDeck}
        onPickScenario={thenStopPreview((scenario: SandboxScenario, might?: number, region?: number, preview?: UnitCampaignPreview) => {
          const map = mapIndexOf(preview?.map);
          setEncounterMap(map >= 0 ? map : undefined);
          const lead = scenario.heroIds[0];
          setArenaOverride(preview?.kind === 'city' && preview.siteName && lead
            ? cityBossArenaOf({ name: preview.siteName, cityBoss: lead }) ?? undefined
            : preview?.kind === 'secret' && lead ? secretBossArenaOf(lead) ?? null : undefined);
          summon(scenario.heroIds, scenario.startsInPlace, might, scenario.dummyPractice, region, scenario.blessings);
        })}
        onPickDeck={pickDeck}
        themePreview={themePreview}
      />
      <footer className="training-footer">
        <Button variant="menu" onClick={thenStopPreview(onExit)}>Leave training</Button>
        <Button variant="menuPrimary" disabled={!canRandomFight} onClick={thenStopPreview(() => { setEncounterMap(undefined); reshuffle(); })}>
          Start random fight
        </Button>
      </footer>
    </section>
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      {!combat ? trainingMenu(<SetupSettings training={trainingSettings} />) : (
        <>
          <div className="h-full" inert={combat.player.hp <= 0 || isDeckOpen}>
            <CombatView
              key={round + ':' + retries}
              combat={combat}
              hasFollowingWave={canRandomFight}
              wavePending={!!pendingHorde}
              character={character}
              onRespec={respec}
              deck={deck}
              onChangeDeck={() => setIsDeckOpen(true)}
              manualTurns={isDeckOpen}
              terrainIndex={encounterMap ?? terrainIndex}
              trainingArenaOverride={arenaOverride}
              musicMuted={themePreview.isPreviewing}
              where={visit ? 'Practice: ' + visit.name : 'Illusion Training'}
              score={0}
              onAction={act}
              trainingSettings={trainingSettings}
              onTestCard={access === null ? grantCard : undefined}
              onExitBattle={() => setIsConfirmingExit(true)}
            />
          </div>
          {isDeckOpen && <TrainingDeckDialog access={access} deck={deck} deckId={deckId}
            customDecks={customDecks} activeCustomId={activeCustomId} onPickDeck={pickDeck}
            onPickCustom={pickCustomDeck} onClose={() => setIsDeckOpen(false)} />}
          {/* A corner tap mid-fight is easy to make by accident, so ask first. */}
          {isConfirmingExit && (
            <ConfirmDialog title="Exit battle?" confirmLabel="Exit" cancelLabel="Keep fighting"
              onConfirm={thenStopPreview(() => { setIsConfirmingExit(false); if (visit) onExit(); else leaveFight(); })}
              onCancel={() => setIsConfirmingExit(false)}>
              {visit ? 'Return to the map. Your conquest is unchanged.' : 'This illusion ends and you return to the training scenarios.'}
            </ConfirmDialog>
          )}
          {combat.player.hp <= 0 && (
            <DeathScreen title="Illusion broken" epitaph="The spell breaks. The wound leaves no mark."
              buttonLabel="Retry training" onContinue={retry} />
          )}
        </>
      )}
      {isProfileOpen && <BattleCharacterSheet training deck={deck} character={character}
        vitals={combat ? { hp: combat.player.hp, maxHp: combat.player.maxHp, guard: combat.player.guard, energy: combat.energy, maxEnergy: combatantBonuses(combat.player).maxEnergy } : undefined}
        onRespec={respec} onAction={act} onClose={() => setIsProfileOpen(false)} />}
    </div>
  );
};

