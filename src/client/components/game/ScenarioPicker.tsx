// ===================================================================
// SCENARIO PICKER
// The target dummies' pause-menu picker, in tabs: Decks (decksets and
// saved custom decks; opens first), Units (every hero in the catalog, one
// by one, to fight alone), Scenarios (preset lineups, SANDBOX_SCENARIOS,
// in regional sections) and Map. Tapping a scenario asks first (fight or not), so a
// stray tap never drops the player into a boss; tapping a deck deals a
// fresh fight from it against the same dummies.
// ===================================================================

import { CustomDeckEditor } from './CustomDeckEditor';
import { MAP_IMAGES, MAP_NAMES, mapIndexOf } from './combat/Backdrop';
import { BOSS_ARENAS, bossArenaOf, secretBossArenaOf, TRAINING_BOSS_ARENAS, type BossArena } from '../../content/bossArenas';
import {
  countUnlockedCards,
  isArenaUnlocked,
  isCardUnlocked,
  isLimited,
  isLineupUnlocked,
  isMapUnlocked,
  type UnlockAccess,
} from '../../../shared/game/unlocks';
import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEventHandler, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import type { HeroId } from '../../../shared/game/heroes';
import { drawSizeOf, type HeroAction } from '../../content/heroLooks';
import { CARD_LOOK, EDGE_ART, ELEMENT_LOOK, RARITY_GEM, RARITY_LABEL, rarityNameColor, TIER_NAME_CLASS, toneVarOf, type Look } from '../../content/visuals';
import { lookOfTerm } from '../../content/glossaryLooks';
import { UnitInfoPanel, UnitInfoTabs, type UnitInfoTab } from './UnitInfo';
import { TabBar } from '../ui/TabBar';
import { HeroFigure } from './combat/HeroFigure';
import { FIGURE_BOUNDS, type FigureBounds } from '../../content/figureBounds';
import { BODY_HEIGHT, BODY_WIDTH, figureAspect, idleSwayScaleOf } from '../../lib/heroFigure';
import { cssVars } from '../../lib/cssVars';
import { Glyph } from '../ui/Glyph';
import { RarityGem } from '../ui/RarityGem';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ThemeSpeaker } from './ThemeSpeaker';
import { MapViewDialog, type MapView } from './MapViewDialog';
import { SectionHeading } from './SectionHeading';
import { PileDialog } from './combat/PileDialog';
import { createCombatant } from '../../../shared/game/combatant';
import { PLAYER_MAX_HP } from '../../../shared/game/rules';
import type { ThemePreviewControls } from '../../hooks/useThemePreview';
import {
  SANDBOX_SCENARIOS,
  ALL_HERO_IDS,
  scenarioTier,
  soloUnitScenario,
  soloUnitSummary,
  type SandboxScenario,
} from '../../../shared/game/sandbox';
import {
  PLAYTEST_DECKS,
  SANDBOX_DECKSET_GROUPS,
  sandboxDeckCards,
  type SandboxDeckId,
  type CustomTrainingDeck,
} from '../../../shared/game/sandboxDecks';
import { DECKSET_RARITY_TARGETS, plannedLegendaries } from '../../../shared/game/decksetCatalog';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { ScenarioPowerBadge, UnitPowerBadge } from './UnitPowerBadge';
import { ScenarioDifficultyBadge } from './ScenarioDifficultyBadge';
import { campaignPreviewRank, campaignPreviewsOf, type UnitCampaignPreview } from '../../../shared/game/campaignUnitPreview';
import { campaignRegionBackdropName, groupMapsByCampaignRegion } from '../../../shared/game/routeLocation';
import { groupTrainingUnitsByRegion, trainingUnitLabels, trainingUnitRegion } from '../../../shared/game/trainingUnitCatalog';
import { groupTrainingScenariosByRegion, trainingScenarioRegion } from '../../../shared/game/trainingScenarioCatalog';
import { useIsAdmin } from '../../lib/adminRole';
import { decksetKeywordsOf, topDecksetKeywords } from '../../../shared/game/decksetKeywords';
import { decksetIconOf } from '../../content/decksetIcon';
import { decksetSplashOf } from '../../content/decksetSplash';
import { FEATURES } from '../../../shared/game/features';
import { DecksetPowerSummary } from './combat/DecksetPowerGraph';
import { LockedPreview } from '../ui/LockedPreview';
import { UNLOCK_HINTS } from '../../content/unlockHints';
import { SearchField } from '../ui/SearchField';
import { filterSectionsByName } from '../../lib/sectionNameSearch';
import './trainingRosterFilter.css';
import { GLOSSARY } from '../../../shared/game/describe';
import { Tooltip } from '../ui/Tooltip';
import './trainingPreviewLoading.css';

// --- TYPES ---
type PickerTab = 'units' | 'scenarios' | 'decks' | 'map';

/** One entry in either tab; nameClass colours the name (scenario tier). */
export type PickerEntry = { id: string; name: string; blurb?: string; nameClass?: string; icon?: string | undefined };

/** One region or general practice section. */
type PickerSection = { id: string; label: string; scenarios: readonly SandboxScenario[] };

// --- CONSTANTS ---
// Tab order; the first tab is the one the picker opens on.
// Decks comes first (Sam, 2026-12-07).
const PICKER_TABS = ['decks', 'units', 'scenarios', 'map'] as const satisfies readonly PickerTab[];
const DEFAULT_PICKER_TAB: PickerTab = PICKER_TABS[0];
const TAB_LABELS: Record<PickerTab, string> = {
  units: 'Units',
  scenarios: 'Scenarios',
  decks: 'Decks',
  map: 'Map',
};


/** Preset fights in campaign order, with mixed practice fights at the end. */
/** Region maps under one heading per campaign region, in atlas order. */
const MAP_GROUPS = groupMapsByCampaignRegion(MAP_NAMES);
const SCENARIO_GROUPS: readonly PickerSection[] = groupTrainingScenariosByRegion(SANDBOX_SCENARIOS);
/** Every unit as a one-on-one scenario, in campaign region order. */
const unitGroups = (heroIds: readonly HeroId[]): readonly PickerSection[] =>
  groupTrainingUnitsByRegion(heroIds).map(group => ({
    id: group.id, label: group.label, scenarios: group.heroIds.map(soloUnitScenario),
  }));
const UNIT_GROUPS = unitGroups(ALL_HERO_IDS);

/** Compact labels keep race and combat style separate from rank and power. */
const UnitIdentity = ({ heroId }: { heroId: HeroId }) => {
  const { race, style } = trainingUnitLabels(heroId);
  return <span className="training-unit-identity">
    <span><span className="sr-only">Race: </span>{race}</span>
    <span><span className="sr-only">Combat style: </span>{style}</span>
  </span>;
};

/** Pick the encounter corresponding to the unit's listed home when possible. */
function trainingPreviews(heroId: HeroId) {
  const previews = campaignPreviewsOf(heroId);
  const home = trainingUnitRegion(heroId);
  return [...previews].sort((a, b) => Number(b.region === home) - Number(a.region === home));
}

/** The relocated Sin scenarios test each boss at the same strength as the campaign fight. */
function relocatedSinPreview(scenario: SandboxScenario) {
  return scenario.id === 'pride' || scenario.id === 'lust'
    ? campaignPreviewsOf(scenario.id).find(preview => preview.kind === 'secret')
    : undefined;
}

/** Dedicated boss art wins; regular units use their atlas region's signature field. */
function unitPreviewBackdrop(heroId: HeroId, preview: UnitCampaignPreview | undefined, fallback: string | undefined) {
  const arena = preview?.kind === 'secret' ? secretBossArenaOf(heroId) : BOSS_ARENAS[heroId];
  if (arena) return arena.image;
  const region = preview?.region ?? trainingUnitRegion(heroId);
  const name = preview?.map ?? (region === undefined ? undefined : campaignRegionBackdropName(region));
  const index = mapIndexOf(name);
  return MAP_IMAGES[index] ?? fallback;
}

// --- UNLOCKS ---
/** The hero ids whose encounter takes place in an arena (any of them opens it). */
const arenaHeroIds = (arena: BossArena): string[] =>
  Object.entries(BOSS_ARENAS).flatMap(([heroId, entry]) => (entry?.name === arena.name ? [heroId] : []));

// --- SUBCOMPONENTS ---
const DECK_EXAMPLES: Partial<Record<SandboxDeckId, readonly CardId[]>> = {
  starterSet: ['backhand', 'arcaneBolt', 'darkCloak'],
  archerSet: ['groundedBolt', 'sharpshooter', 'sunspike'],
  rangerSet: ['scatterShot', 'rainOfThorns', 'chaosBarrage'],
  meleeSet: ['razorsReturn', 'windwardCut', 'wardbreaker'],
  bluntSet: ['hammerWindup', 'faultlineTap', 'sunderingBlow'],
  rogueSet: ['adderJabs', 'venomFeint', 'cutpursesBreath'],
  assassinSet: ['whisperblade', 'crimsonSever', 'redRefrain'],
  magicSet: ['dispel', 'starLance', 'arcaneCascade'],
  cursedSet: ['whisperHex', 'vexingWord', 'reap'],
  guardSet: ['boneWard', 'bulwark', 'standFirm'],
  movementSet: ['instinct', 'ironAdvance', 'crosswindStep'],
  imbueSet: ['lifeThread', 'crownEtching', 'wardScript'],
  otherSet: ['antidote', 'swiftTonic', 'clearMind'],
  fireSet: ['crownOfCinders', 'funeralStar', 'cataclysm'],
  frostSet: ['wintersGrasp', 'rimeFamiliar', 'avalancheBell'],
  lightningSet: ['stormFront', 'overcharge', 'stormArrow'],
  healingSet: ['siphonArrow', 'drain', 'siphonBolt'],
  stackedBuffs: ['sap', 'bulwark', 'instinct'],
  all: ['twinDaggers', 'frostBolt', 'boneWard'],
  newCards: sandboxDeckCards('newCards').slice(0, 3),
  lightning: ['forkedBolt', 'staticCharge', 'overcharge'],
  hex: ['hemorrhage', 'mourningCurse', 'chainsOfGrief'],
  fire: ['sear', 'emberRune', 'hexfire'],
  poison: ['venomDart', 'venomCoat', 'rainOfThorns'],
  bleed: ['serratedSlash', 'reapingCuts', 'barbedVolley'],
  afflictions: ['frostBolt', 'sapStrength', 'vexingWord'],
  sharp: ['twinDaggers', 'flurry', 'serratedSlash'],
  blunt: ['decimate', 'hurlAside', 'backhand'],
  range: ['blackArrow', 'retreatingShot', 'wildVolley'],
  movement: ['evasiveStep', 'forcePush', 'beckon'],
  defense: ['boneWard', 'spikedGuard', 'plateArmor'],
};

export const DECK_PREVIEW_PLAYER = createCombatant(PLAYER_MAX_HP, PLAYER_MAX_HP);

const FEATURED_HEROES: Record<string, readonly HeroId[]> = {
  holyDragon: ['holyDragon'],
  mixedRows: ['shieldmaiden', 'squire', 'bard'],
  archers: ['archer', 'archer', 'archer'],
  tankWall: ['shieldmaiden', 'priest', 'shieldmaiden'],
  elites: ['paladin', 'squire', 'archmage'],
  champion: ['valen', 'priest', 'bard'],
  ballista: ['ballista', 'archer', 'shieldmaiden'],
};

/**
 * Inline style that scales a figure so its measured drawing fills the
 * arena card by the shared margin, centred (rules in .training-portrait).
 */
const portraitStyle = (bounds: FigureBounds): CSSProperties =>
  cssVars({
    '--body-width': BODY_WIDTH[bounds.size],
    '--body-height': BODY_HEIGHT,
    '--fit-x': bounds.x,
    '--fit-y': bounds.y,
    '--fit-width': bounds.width,
    '--fit-height': bounds.height,
  });

// Chief's square sprite has transparent padding. Fit its measured silhouette on the solo tile only.
const CHIEF_TILE_BOUNDS: FigureBounds = { size: 1.5, x: 15.18, y: 33.21, width: 48.57, height: 62.74 };

/**
 * One hero in a lineup preview; a measured boss is fitted to the card.
 * Given an action (the unit info showcase), the lead sways like it does
 * in the arena and plays that move.
 */
const PreviewFigure = ({ heroId, isLead, action, deferred, tile, solo }: { heroId: HeroId; isLead: boolean; action?: HeroAction | null | undefined; deferred: boolean; tile: boolean; solo: boolean }) => {
  const bounds = tile && solo && heroId === 'ragnaFrostmantle'
    ? CHIEF_TILE_BOUNDS
    : isLead ? FIGURE_BOUNDS[heroId] : undefined;
  const size = bounds?.size ?? drawSizeOf({ heroId });
  const placeholder = <span className="training-art-silhouette" />;
  const figure = deferred ? placeholder
    : <HeroFigure heroId={heroId} size={size} action={action ?? null} previewPlaceholder={tile ? placeholder : undefined} />;
  const sway = idleSwayScaleOf(size, bounds);
  return (
    <span
      className={bounds ? 'training-portrait' : isLead ? 'training-figure training-figure-lead' : 'training-figure'}
      data-training-inquisitor={heroId === 'inquisitor' || undefined}
      style={bounds ? portraitStyle(bounds) : cssVars({ '--training-aspect': figureAspect(size) })}
    >
      {action === undefined ? figure : (
        <span className="block h-full w-full origin-bottom animate-hero-sway"
          style={cssVars({ '--sway-px': 2 * sway, '--sway-tilt': 0.6 * sway })}>
          {figure}
        </span>
      )}
    </span>
  );
};

// One observer per scroll panel; previews start near the viewport, not
// all at once. Text and controls stay mounted and usable, even without art.
type TrainingArtWatcher = { observer: IntersectionObserver; reveal: Map<Element, () => void> };
const artWatchers = new WeakMap<Element, TrainingArtWatcher>();

function observeTrainingArt(panel: Element, element: Element, onReady: () => void) {
  let watcher = artWatchers.get(panel);
  if (!watcher) {
    const reveal = new Map<Element, () => void>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const notify = reveal.get(entry.target);
        observer.unobserve(entry.target);
        reveal.delete(entry.target);
        notify?.();
      }
    }, { root: panel, rootMargin: '120px 0px' });
    watcher = { observer, reveal };
    artWatchers.set(panel, watcher);
  }
  const { observer, reveal } = watcher;
  reveal.set(element, onReady);
  observer.observe(element);
  return () => {
    observer.unobserve(element);
    reveal.delete(element);
    if (reveal.size === 0 && artWatchers.get(panel) === watcher) {
      observer.disconnect();
      artWatchers.delete(panel);
    }
  };
}

function TrainingBackdrop({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  return <img alt="" src={src} decoding="async" fetchPriority="low"
    className="training-art-backdrop" data-ready={ready || undefined}
    onLoad={() => setReady(true)} onError={() => setReady(false)} />;
}

const ScenarioPreview = ({ scenario, terrain, action, overlay }: {
  scenario: SandboxScenario;
  terrain: string | undefined;
  action?: HeroAction | null | undefined;
  /** Drawn on top of the art (the difficulty tag). */
  overlay?: ReactNode;
}) => {
  const tile = action === undefined;
  const root = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(!tile || typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (!tile || visible) return;
    const element = root.current;
    const panel = element?.closest('.training-entries');
    if (element && panel) return observeTrainingArt(panel, element, () => setVisible(true));
  }, [tile, visible]);
  return <span ref={root} className="training-art training-lineup"
    data-portrait-preview={tile ? undefined : true} data-deferred-art={tile && !visible || undefined} aria-hidden="true">
    {visible && (tile ? terrain && <TrainingBackdrop src={terrain} key={terrain} /> : <ProgressiveImg alt="" src={terrain} />)}
    {(FEATURED_HEROES[scenario.id] ?? scenario.heroIds.slice(0, 3)).map((heroId, i) => (
      <PreviewFigure heroId={heroId} isLead={i === 0} action={i === 0 ? action : undefined}
        deferred={!visible} tile={tile} solo={scenario.heroIds.length === 1} key={i} />
    ))}
    {overlay}
  </span>;
};

// --- DECKSET SPLASHES ---
/** A deckset's splash art, with its mark overlaid in the bottom-left corner. */
export function DecksetSplash({ src, icon }: { src: string; icon?: string | undefined }) {
  const root = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (visible) return;
    const element = root.current;
    const entries = element?.closest('.training-entries');
    // The modal scrolls its body; the regular picker scrolls the grid itself.
    const panel = entries?.classList.contains('training-deck-dialog-entries') ? entries.parentElement : entries;
    if (element && panel) return observeTrainingArt(panel, element, () => setVisible(true));
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [visible]);
  return <span className="training-art training-deckset-splash" ref={root} aria-hidden="true">
    {visible && <ProgressiveImg src={src} alt="" decoding="async" fetchPriority="low" />}
    {icon && <span className="training-deckset-mark"><img src={icon} alt="" /></span>}
  </span>;
}

const DeckPreview = ({ cards }: { cards: readonly CardId[] }) => (
  <span className="training-art training-deck-art" aria-hidden="true">
    {cards.map((cardId, index) => {
      const card = getCard(cardId);
      const look = CARD_LOOK[card.type];
      const glyph = card.element
        ? ELEMENT_LOOK[card.element].glyph
        : ((card.edge && EDGE_ART[card.edge]) ?? look.glyph);
      return (
        <span
          className={`training-card ${look.frameClass}`}
          key={index}
          data-card-id={cardId}
          data-card-type={card.type}
        >
          <span className="training-card-art">
            <Glyph name={glyph} />
          </span>
          <span className="training-card-name" style={{ color: rarityNameColor(card.rarity) }}>{card.name}</span>
        </span>
      );
    })}
  </span>
);

/** One entry: its name and a line on what it tests; lit when active. */
export const EntryButton = ({
  entry,
  preview,
  isActive,
  onPick,
  details,
  footer,
}: {
  entry: PickerEntry;
  preview: ReactNode;
  isActive: boolean;
  onPick: MouseEventHandler<HTMLButtonElement>;
  details?: ReactNode;
  footer?: ReactNode;
}) => (
  <button
    type="button"
    onClick={onPick}
    aria-pressed={isActive}
    className="training-entry"
  >
    <FantasyOrnament />
    {preview}
    <span className="training-entry-copy">
      <span className="training-entry-name">
        <span className={`font-display text-sm font-black ${entry.nameClass ?? 'text-ink'}`}>
          {entry.icon && <img src={entry.icon} alt="" className="mr-1 inline-block size-4 align-text-bottom" />}
          {entry.name}
        </span>
      </span>
      {entry.blurb && (
        <span className="text-[11px] leading-tight text-ink/70">
          {entry.blurb}
        </span>
      )}
      {details}
    </span>
    {footer}
  </button>
);



/**
 * Asks whether to fight the tapped scenario before it starts. With
 * showMoves (a unit's info icon), it also lists that unit's attacks.
 */
const FightPrompt = ({
  scenario,
  showMoves,
  terrain,
  onFight,
  onBack,
}: {
  scenario: SandboxScenario;
  showMoves: boolean;
  /** Backdrop for the Sprite tab. */
  terrain: string | undefined;
  onFight: (storyMight?: number, region?: number, preview?: UnitCampaignPreview) => void;
  onBack: () => void;
}) => {
  const [heroId] = scenario.heroIds;
  // Sprite opens first.
  const [tab, setTab] = useState<UnitInfoTab>('sprite');
  const isUnitInfo = showMoves && heroId !== undefined;
  const isSoloUnit = heroId !== undefined && scenario.id.startsWith('unit:');
  const campaign = isSoloUnit ? trainingPreviews(heroId) : [];
  const [picked, pickEncounter] = useState(0);
  const preview = campaign[picked] ?? relocatedSinPreview(scenario);
  const might = preview?.might;
  const region = preview?.region ?? scenario.region ?? (isSoloUnit ? trainingUnitRegion(heroId) : undefined);
  const backdrop = heroId !== undefined && (isSoloUnit || preview) ? unitPreviewBackdrop(heroId, preview, terrain) : terrain;
  const isAdmin = useIsAdmin();
  const summary = isSoloUnit ? soloUnitSummary(heroId, might, region, campaignPreviewRank(preview)) : scenario.blurb;
  const context = heroId !== undefined && (isSoloUnit || preview) && <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
    {campaign.length > 1 ? <select aria-label="Unit encounter" value={picked}
      onChange={event => pickEncounter(Number(event.target.value))}
      className="max-w-full rounded border border-current/30 bg-surface px-2 py-1 text-current">
      {campaign.map((entry, index) => <option key={entry.label} value={index}>{entry.label}</option>)}
    </select> : <span>{preview?.label ?? 'Base training'}</span>}
    {isAdmin && <UnitPowerBadge heroId={heroId} might={might} region={region} encounter={preview?.label} />}
  </div>;
  // A unit's info pins its blurb and tabs on top; only the tab's view scrolls.
  return (
    <ConfirmDialog
      title={(showMoves ? '' : 'Fight ') + scenario.name + (showMoves ? '' : '?')}
      header={isUnitInfo && <>{summary}<UnitIdentity heroId={heroId} />{context}<UnitInfoTabs tab={tab} onTab={setTab} /></>}
      confirmLabel="Fight"
      cancelLabel={showMoves ? 'Close' : 'Not now'}
      onConfirm={() => onFight(might, region, preview)}
      onCancel={onBack}
    >
      {isUnitInfo
        ? <UnitInfoPanel heroId={heroId} tab={tab} might={might} region={region} rank={campaignPreviewRank(preview)} renderSprite={(action) => <ScenarioPreview scenario={scenario} terrain={backdrop} action={action} />} />
        : <>{summary}{context}</>}
    </ConfirmDialog>
  );
};

/** A boss arena in the map viewer: its backdrop and the boss theme. */
const arenaView = (arena: BossArena): MapView => ({
  name: arena.name,
  image: arena.image,
  theme: { key: 'arena:' + arena.name, isBoss: true, arena },
});

/** A region map in the map viewer: its backdrop and its own score. */
const regionView = (name: string, index: number): MapView => ({
  name,
  image: MAP_IMAGES[index],
  theme: { key: 'region:' + name, isBoss: false, mapId: name },
});

/** The round "i" that opens a unit's attacks, over the corner of its card. */
export const InfoButton = ({ name, onInfo, label = 'Attacks' }: { name: string; onInfo: MouseEventHandler<HTMLButtonElement>; label?: string }) => (
  <button type="button" className="training-info" aria-label={label + ' of ' + name} title={label} aria-haspopup="dialog" onClick={onInfo}>
    i
  </button>
);

/** Training entries under headings; a tap asks to fight first. */
const ScenarioSections = ({
  groups,
  access,
  terrainIndex,
  onPick,
  onInfo,
  themePreview,
}: {
  groups: readonly PickerSection[];
  /** Lineups with a unit not killed yet show blurred under a padlock. */
  access: UnlockAccess;
  terrainIndex: number;
  onPick: (scenario: SandboxScenario) => void;
  /** Set on the Units tab: each card gets an info icon for its attacks. */
  onInfo?: ((scenario: SandboxScenario) => void) | undefined;
  themePreview: ThemePreviewControls;
}) =>
  groups.map(group => ({ ...group, scenarios: group.scenarios.filter(scenario => access === null || !scenario.adminOnly) }))
    .filter(group => group.scenarios.length > 0).map((group) => (
    <Fragment key={group.id}>
      <SectionHeading>{group.label}</SectionHeading>
      {group.scenarios.map((scenario) => (
        <LockedPreview
          key={scenario.id}
          isLocked={!isLineupUnlocked(access, scenario.heroIds)}
          hint={onInfo ? UNLOCK_HINTS.unit : UNLOCK_HINTS.scenario}
        >
          <div className="training-custom-tile">
            <ScenarioEntry
              scenario={scenario}
              isUnit={Boolean(onInfo)}
              terrainIndex={terrainIndex}
              onPick={onPick}
              themePreview={themePreview}
            />
            {onInfo && <InfoButton name={scenario.name} onInfo={() => onInfo(scenario)} />}
          </div>
        </LockedPreview>
      ))}
    </Fragment>
  ));

/** One scenario card; a boss scenario also gets a speaker for its theme. */
const ScenarioEntry = ({
  scenario,
  isUnit,
  terrainIndex,
  onPick,
  themePreview,
}: {
  scenario: SandboxScenario;
  /** A Units tab card (one hero): admins see its power level. */
  isUnit: boolean;
  terrainIndex: number;
  onPick: (scenario: SandboxScenario) => void;
  themePreview: ThemePreviewControls;
}) => {
  const isAdmin = useIsAdmin();
  const tier = scenarioTier(scenario);
  const arena = bossArenaOf(scenario.heroIds);
  const [heroId] = scenario.heroIds;
  const preview = isUnit && heroId !== undefined ? trainingPreviews(heroId)[0] : relocatedSinPreview(scenario);
  const blurb = (isUnit || preview) && heroId !== undefined
    ? soloUnitSummary(heroId, preview?.might, preview?.region ?? trainingUnitRegion(heroId), campaignPreviewRank(preview)) : scenario.blurb;
  const card = (
    <EntryButton
      entry={{ ...scenario, blurb, nameClass: TIER_NAME_CLASS[tier] }}
      details={isUnit && heroId !== undefined ? <UnitIdentity heroId={heroId} /> : undefined}
      footer={isAdmin && (isUnit
        ? heroId !== undefined && <UnitPowerBadge heroId={heroId} might={preview?.might} region={preview?.region ?? trainingUnitRegion(heroId)} encounter={preview?.label} inFooter />
        : <ScenarioPowerBadge heroIds={scenario.heroIds} might={preview?.might} region={preview?.region ?? trainingScenarioRegion(scenario)} />)}
      preview={
        <ScenarioPreview scenario={scenario} overlay={!isUnit && <ScenarioDifficultyBadge scenario={scenario} />} terrain={isUnit && heroId !== undefined
          ? unitPreviewBackdrop(heroId, preview, MAP_IMAGES[terrainIndex])
          : arena?.image ?? MAP_IMAGES[terrainIndex]} />
      }
      isActive={false}
      onPick={() => onPick(scenario)}
    />
  );
  if (tier !== 'boss') return card;
  return (
    <>
      {card}
      <ThemeSpeaker
        preview={{ key: 'scenario:' + scenario.id, isBoss: true, arena }}
        name={scenario.name}
        controls={themePreview}
      />
    </>
  );
};

type DeckChoiceProps = {
  access: UnlockAccess;
  deckId: SandboxDeckId;
  customDecks: readonly CustomTrainingDeck[];
  activeCustomId: string | null;
  onPickDeck: (id: SandboxDeckId) => void;
  onPickCustom: (id: string) => void;
};

type ViewedDeck = { name: string; cards: readonly CardId[]; lockUnseen?: boolean; showCardPower?: boolean; groupByRarity?: boolean; preserveOrder?: boolean; opener: HTMLButtonElement };

/** Reuses the same presets and custom deck tiles in setup and in combat. */
const TrainingDeckEntries = ({
  access, deckId, customDecks, activeCustomId, onPickDeck, onPickCustom, onView, onEdit,
}: DeckChoiceProps & { onView: (deck: ViewedDeck) => void; onEdit?: (id: string) => void }) => {
  const isAdmin = useIsAdmin();
  const limited = isLimited(access);
  const playtests = { label: 'Playtests', decks: PLAYTEST_DECKS };
  const sections = [...SANDBOX_DECKSET_GROUPS, playtests];
  return (
  <>
    {customDecks.length > 0 && <SectionHeading>Custom decks</SectionHeading>}
    {customDecks.map((deck) => (
      <div className="training-custom-tile" key={deck.id}>
        <EntryButton
          entry={{
            id: deck.id,
            name: deck.name,
            blurb: deck.cards.length + ' cards',
          }}
          preview={
            <DeckPreview cards={[...new Set(deck.cards)].slice(0, 3)} />
          }
          isActive={activeCustomId === deck.id}
          onPick={() => onPickCustom(deck.id)}
        />
        <InfoButton name={deck.name} label="View cards" onInfo={event => onView({ ...deck, opener: event.currentTarget })} />
        {onEdit && <button
          type="button"
          className="training-deck-edit"
          aria-label={'Edit ' + deck.name}
          onClick={() => onEdit(deck.id)}
        >
          Edit
        </button>}
      </div>
    ))}
    {/* Everyone browses the decksets; only admins train with them or see Playtests. */}
    {sections.filter(section => !limited || section !== playtests).map(({ label, decks }) => (
      <Fragment key={label}>
        <SectionHeading>{label}</SectionHeading>
        {decks.map(deck => {
          const cards = sandboxDeckCards(deck.id);
          const legendaryTarget = plannedLegendaries(deck.id);
          const splash = decksetSplashOf(deck.id);
          const icon = decksetIconOf(deck.id);
          // A player's tap opens the cards (blurring unseen ones); an admin's picks the deck.
          const view = (opener: HTMLButtonElement) => onView({ name: deck.name, cards, lockUnseen: limited, showCardPower: true, groupByRarity: legendaryTarget !== 0 || deck.id === 'imbueSet' || deck.id === 'starterSet', preserveOrder: deck.id === 'newCards', opener });
          return <div className="training-custom-tile" key={deck.id}>
            <EntryButton
              entry={{
                ...deck,
                blurb: deck.blurb,
                // The mark sits on the splash art; only art-less tiles keep it by the name.
                icon: splash ? undefined : icon,
              }}
              preview={splash ? <DecksetSplash src={splash} icon={icon} /> : <DeckPreview cards={DECK_EXAMPLES[deck.id] ?? cards.slice(0, 3)} />}
              details={<>
                {FEATURES.decksetKeywordBadges && <DecksetKeywordBadges cards={cards} />}
                {(legendaryTarget !== 0 || deck.id === 'imbueSet') && <DecksetRarityCounts access={access} cards={cards} legendaryTarget={legendaryTarget} />}
              </>}
              footer={isAdmin ? <DecksetPowerSummary cards={cards} /> : limited ? <DecksetFoundCount access={access} cards={cards} /> : undefined}
              isActive={!limited && !activeCustomId && deck.id === deckId}
              onPick={event => limited ? view(event.currentTarget) : onPickDeck(deck.id)}
            />
            <InfoButton name={deck.name} label="View cards" onInfo={event => view(event.currentTarget)} />
          </div>;
        })}
      </Fragment>
    ))}
  </>
  );
};

/** A player's progress through a deckset: distinct cards they have had in a run deck. */
function DecksetFoundCount({ access, cards }: { access: UnlockAccess; cards: readonly CardId[] }) {
  const { found, total } = countUnlockedCards(access, cards);
  // Reuses the admin power footer frame so both tile footers line up.
  return <span className="deckset-power-summary deckset-power-footer"><strong>Found {found} of {total} cards</strong></span>;
}

/**
 * Each rarity's count on a deckset tile. Players see found/total (cards
 * they have had in a run deck out of the deckset's cards of that rarity);
 * admins see the deckset's count against its planned rarity target.
 */
function DecksetRarityCounts({ access, cards, legendaryTarget }: { access: UnlockAccess; cards: readonly CardId[]; legendaryTarget: 0 | keyof typeof DECKSET_RARITY_TARGETS }) {
  const limited = isLimited(access);
  const totals = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
  const found = { ...totals };
  for (const id of new Set(cards)) {
    const rarity = getCard(id).rarity;
    if (rarity === 'basic') continue;
    totals[rarity]++;
    if (isCardUnlocked(access, id)) found[rarity]++;
  }
  // COUNT TEXT: "found/total" for players, "count/target" (or just count) for admins.
  const countText = (rarity: keyof typeof totals, target: number) =>
    limited ? found[rarity] + '/' + totals[rarity] : totals[rarity] + (legendaryTarget ? '/' + target : '');
  const titleOf = (rarity: keyof typeof totals, target: number) =>
    RARITY_LABEL[rarity] + ': ' + (limited ? found[rarity] + ' of ' + totals[rarity] + ' found'
      : totals[rarity] + (legendaryTarget ? ' of ' + target + ' planned' : ''));
  return <span className="training-deckset-rarities">
    <span className="sr-only">{limited ? 'Cards found by rarity:' : legendaryTarget ? 'Rarity targets:' : 'Rarity counts:'} </span>
    {DECKSET_RARITY_TARGETS[legendaryTarget || 3].map(([rarity, target]) => (
      <span key={rarity} className="training-rarity-count" data-rarity={rarity} title={titleOf(rarity, target)}>
        <RarityGem gemClass={RARITY_GEM[rarity] ?? ''} className="relative inline-block shrink-0" />
        <span className="sr-only">{RARITY_LABEL[rarity]} </span>
        {countText(rarity, target)}
      </span>
    ))}
  </span>;
}

const DECKSET_RULE_LOOKS = new Map<string, Look>([
  ['Summon', { glyph: 'targeting', toneClass: 'text-ink' }],
  ['Trigger', { glyph: 'bolt', toneClass: 'text-energy' }],
  ['Draw', { glyph: 'cards', toneClass: 'text-ink' }],
  ['Energy', { glyph: 'bolt', toneClass: 'text-energy' }],
  ['Wild Imbue', { glyph: 'cards', toneClass: 'text-imbue' }],
  ['Overkill', { glyph: 'skull', toneClass: 'text-hp' }],
]);

// Warm to cool, with neutral tones last. Keep exact colors adjacent.
const DECKSET_TONE_ORDER = new Map([
  'hp', 'bleed', 'burn', 'buff', 'movement', 'enfeeble', 'accent', 'energy', 'shock',
  'poison', 'heal', 'imbue', 'frost', 'magic', 'guard', 'weaken', 'hex', 'vex',
  'range', 'ink-muted', 'ink',
].map((tone, index) => ['text-' + tone, index] as const));

export function DecksetKeywordBadges({ cards, limit, packed = false }: { cards: readonly CardId[]; limit?: number; packed?: boolean }) {
  const keywords = (limit ? topDecksetKeywords(cards, limit) : decksetKeywordsOf(cards)).map(keyword => ({
    keyword,
    look: lookOfTerm(keyword) ?? DECKSET_RULE_LOOKS.get(keyword),
  }));
  if (!keywords.length) return null;
  const rank = (look: Look | undefined) => DECKSET_TONE_ORDER.get(look?.toneClass ?? 'text-ink') ?? DECKSET_TONE_ORDER.size;
  keywords.sort((a, b) => rank(a.look) - rank(b.look)
    || (a.look?.toneClass ?? '').localeCompare(b.look?.toneClass ?? '')
    || a.keyword.localeCompare(b.keyword));
  // PACKED: pair the longest badge with the shortest, then the next pair, so short
  // badges fill the gaps beside long ones and every row comes out about even.
  if (packed) {
    const byLength = [...keywords].sort((a, b) => b.keyword.length - a.keyword.length);
    keywords.splice(0, keywords.length, ...byLength.flatMap((item, index) => index < Math.ceil(byLength.length / 2)
      ? [item, ...(byLength[byLength.length - 1 - index] && byLength.length - 1 - index > index ? [byLength[byLength.length - 1 - index]!] : [])] : []));
  }
  return <span className="training-deckset-keywords">
    <span className="sr-only">Keywords: </span>
    {keywords.map(({ keyword, look }) => {
      const chip = <span key={keyword} className="training-keyword-chip" style={look ? { '--keyword-color': toneVarOf(look) } as CSSProperties : undefined}>
        <Glyph name={look?.glyph ?? 'book'} className="training-keyword-icon" />
        {keyword}
      </span>;
      // Hover a chip to read what the keyword does (same glossary text as cards).
      const info = GLOSSARY[keyword] ?? GLOSSARY[keyword.replace('Backstep', 'Back Step')];
      return info ? <Tooltip key={keyword} isInline content={{ title: info.label, description: info.description }}>{chip}</Tooltip> : chip;
    })}
  </span>;
}

/** Chooses a new deck without going through the arena or scenario tabs. */
export const TrainingDeckDialog = ({
  deck, onClose, ...choices
}: DeckChoiceProps & { deck: readonly CardId[]; onClose: () => void }) => {
  const [viewedDeck, setViewedDeck] = useState<Omit<ViewedDeck, 'opener'> | null>(null);
  if (viewedDeck) return (
    <PileDialog pile="deck" cards={viewedDeck.cards} showCardPower={viewedDeck.showCardPower} groupByRarity={viewedDeck.groupByRarity} preserveOrder={viewedDeck.preserveOrder} titleOverride={viewedDeck.name} attacker={DECK_PREVIEW_PLAYER}
      isCardLocked={viewedDeck.lockUnseen ? id => !isCardUnlocked(choices.access, id) : undefined}
      usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setViewedDeck(null)} />
  );
  return (
    <ModalDialog title="Change Deck" isWide onDismiss={onClose} actions={<Button variant="menu" onClick={onClose}>Close</Button>}>
      <div className="training-entries training-deck-dialog-entries" data-training-tab="decks">
        {isLimited(choices.access) && (
          <EntryButton entry={{ id: 'all', name: 'Unlocked cards' }} preview={null}
            isActive={!choices.activeCustomId} onPick={() => { choices.onPickDeck('all'); onClose(); }} />
        )}
        <TrainingDeckEntries {...choices} onView={setViewedDeck}
          onPickDeck={id => { choices.onPickDeck(id); onClose(); }}
          onPickCustom={id => { choices.onPickCustom(id); onClose(); }} />
      </div>
      <Button variant="menu" onClick={() => setViewedDeck({ name: 'Current deck', cards: deck })}>View current deck</Button>
    </ModalDialog>
  );
};

// --- COMPONENT ---
/** Renders the tabs and the active tab's entries in a two-column grid. */
export const ScenarioPicker = ({
  renderHeader,
  terrainIndex,
  access,
  onPickMap,
  activeArena,
  onPickArena,
  deckId,
  customDecks,
  activeCustomId,
  onPickCustom,
  onSaveCustom,
  onPickScenario,
  onPickDeck,
  themePreview,
}: {
  /** Renders the banner above the tabs; openDeck jumps to a new custom deck. */
  renderHeader: (openDeck: () => void) => ReactNode;
  terrainIndex: number;
  /** What the viewer has unlocked; null shows everything (admins). */
  access: UnlockAccess;
  onPickMap: (index: number) => void;
  activeArena?: BossArena | undefined;
  onPickArena: (arena: BossArena) => void;
  deckId: SandboxDeckId;
  customDecks: readonly CustomTrainingDeck[];
  activeCustomId: string | null;
  onPickCustom: (id: string) => void;
  onSaveCustom: (name: string, cards: CardId[], id?: string) => void;
  onPickScenario: (scenario: SandboxScenario, storyMight?: number, region?: number, preview?: UnitCampaignPreview) => void;
  onPickDeck: (deckId: SandboxDeckId) => void;
  /** Plays a boss arena's theme from the speaker on its card. */
  themePreview: ThemePreviewControls;
}) => {
  const [tab, setTab] = useState<PickerTab>(DEFAULT_PICKER_TAB);
  // Typed unit name; narrows the unit roster.
  const [unitQuery, setUnitQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [viewedDeck, setViewedDeck] = useState<ViewedDeck | null>(null);
  // The scenario waiting on the fight-or-not answer, if any.
  const [pending, setPending] = useState<SandboxScenario | null>(null);
  // The boss arena shown full size in its info dialog, if any.
  const [viewedMap, setViewedMap] = useState<MapView | null>(null);
  // True when the prompt was opened from a unit's info icon (lists its attacks).
  const [isShowingMoves, setShowingMoves] = useState(false);
  const askToFight = (scenario: SandboxScenario, showMoves: boolean) => {
    setShowingMoves(showMoves);
    setPending(scenario);
  };
  const draft = customDecks.find((deck) => deck.id === editing);
  const shownUnitGroups = filterSectionsByName(UNIT_GROUPS, unitQuery);

  // Closing the menu (resume, pause toggle) ends any theme preview.
  const stopPreview = themePreview.stop;
  useEffect(() => stopPreview, [stopPreview]);
  return (
    <>
    <div inert={viewedDeck !== null}>{renderHeader(() => { setTab('decks'); setEditing(''); })}</div>
    <section className="training-picker">
      <div inert={viewedDeck !== null}><TabBar ids={PICKER_TABS} labels={TAB_LABELS} tab={tab} onTab={setTab} /></div>
      {pending && (access === null || !pending.adminOnly) && (
        <FightPrompt
          scenario={pending}
          showMoves={isShowingMoves}
          terrain={bossArenaOf(pending.heroIds)?.image ?? MAP_IMAGES[terrainIndex]}
          onFight={(might, region, preview) => { setPending(null); onPickScenario(pending, might, region, preview); }}
          onBack={() => setPending(null)}
        />
      )}
      {viewedMap && (
        <MapViewDialog view={viewedMap} themePreview={themePreview} onClose={() => setViewedMap(null)} />
      )}
      {viewedDeck && (
        <PileDialog pile="deck" cards={viewedDeck.cards} showCardPower={viewedDeck.showCardPower} groupByRarity={viewedDeck.groupByRarity} preserveOrder={viewedDeck.preserveOrder} titleOverride={viewedDeck.name} attacker={DECK_PREVIEW_PLAYER}
          isCardLocked={viewedDeck.lockUnseen ? id => !isCardUnlocked(access, id) : undefined}
          usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => {
            setViewedDeck(null);
            requestAnimationFrame(() => viewedDeck.opener.focus({ preventScroll: true }));
          }} />
      )}
      {editing !== null && (
        <CustomDeckEditor
          initial={draft}
          isCardAllowed={(cardId) => isCardUnlocked(access, cardId)}
          onClose={() => setEditing(null)}
          onSave={(name, cards) => {
            onSaveCustom(name, cards, draft?.id);
            setEditing(null);
          }}
        />
      )}
      <div
        key={tab}
        className="training-entries"
        data-training-tab={tab}
        role="tabpanel"
        aria-label={TAB_LABELS[tab]}
        inert={viewedDeck !== null}
      >
        {tab === 'units' && (
          <div className="training-roster-filter" role="search" aria-label="Search training units">
            <SearchField className="training-unit-search" label="Search units" placeholder="Search units…"
              value={unitQuery} onChange={setUnitQuery} />
          </div>
        )}
        {tab === 'units' && shownUnitGroups.length === 0 && (
          <p className="training-unit-search-empty">No units match “{unitQuery.trim()}”.</p>
        )}
        {tab === 'scenarios' || tab === 'units' ? (
          <ScenarioSections
            groups={tab === 'units' ? shownUnitGroups : SCENARIO_GROUPS}
            access={access}
            terrainIndex={terrainIndex}
            onPick={(scenario) => askToFight(scenario, false)}
            onInfo={tab === 'units' ? (scenario) => askToFight(scenario, true) : undefined}
            themePreview={themePreview}
          />
        ) : tab === 'map' ? (
          <>
          <SectionHeading>Boss arenas</SectionHeading>
          {TRAINING_BOSS_ARENAS.map(arena => (
            <LockedPreview key={arena.name} isLocked={!isArenaUnlocked(access, arenaHeroIds(arena))} hint={UNLOCK_HINTS.map}>
            <div className="training-custom-tile">
              <button type="button" className="training-map"
                aria-pressed={arena.name === activeArena?.name} onClick={() => onPickArena(arena)}>
                <ProgressiveImg alt="" src={arena.image} />
                <span>{arena.name}</span>
              </button>
              <InfoButton name={arena.name} label="View" onInfo={() => setViewedMap(arenaView(arena))} />
            </div>
            </LockedPreview>
          ))}
          {MAP_GROUPS.map(group => (
          <Fragment key={group.id}>
          <SectionHeading>{group.label}</SectionHeading>
          {group.mapIndices.map(index => {
            const name = MAP_NAMES[index] ?? '';
            return (
            <LockedPreview key={name} isLocked={!isMapUnlocked(access, name)} hint={UNLOCK_HINTS.map}>
            <div className="training-custom-tile">
              <button
                type="button"
                className="training-map"
                aria-pressed={!activeArena && index === terrainIndex}
                onClick={() => onPickMap(index)}
              >
                <ProgressiveImg alt="" src={MAP_IMAGES[index]} />
                <span>{name}</span>
              </button>
              <InfoButton name={name} label="View" onInfo={() => setViewedMap(regionView(name, index))} />
            </div>
            </LockedPreview>
            );
          })}
          </Fragment>
          ))}
          </>
        ) : (
          <>
            <TrainingDeckEntries access={access} deckId={deckId} customDecks={customDecks} activeCustomId={activeCustomId}
              onPickDeck={onPickDeck} onPickCustom={onPickCustom} onView={setViewedDeck} onEdit={setEditing} />
          </>
        )}
      </div>
    </section>
    </>
  );
};
