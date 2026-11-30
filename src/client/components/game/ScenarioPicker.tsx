// ===================================================================
// SCENARIO PICKER
// The target dummies' pause-menu picker, in tabs: Scenarios (preset
// lineups, SANDBOX_SCENARIOS, in unit type sections), Units (every hero
// in the catalog, one by one, to fight alone), Decks (themed test decks,
// SANDBOX_DECKS) and Map. Tapping a scenario asks first (fight or not), so a
// stray tap never drops the player into a boss; tapping a deck deals a
// fresh fight from it against the same dummies.
// ===================================================================

import { CustomDeckEditor } from './CustomDeckEditor';
import { MAP_IMAGES, MAP_NAMES } from './combat/Backdrop';
import { BOSS_ARENAS, bossArenaOf, TRAINING_BOSS_ARENAS, type BossArena } from '../../content/bossArenas';
import {
  isArenaUnlocked,
  isCardUnlocked,
  isLimited,
  isLineupUnlocked,
  isMapUnlocked,
  type UnlockAccess,
} from '../../../shared/game/unlocks';
import { Fragment, useEffect, useState, type CSSProperties, type MouseEventHandler, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../shared/game/cards';
import { newestCardIds } from '../../../shared/game/cardReleases';
import type { HeroId } from '../../../shared/game/heroes';
import { drawSizeOf, type HeroAction } from '../../content/heroLooks';
import { CARD_LOOK, EDGE_ART, ELEMENT_LOOK, TIER_NAME_CLASS } from '../../content/visuals';
import { UnitInfoPanel, UnitInfoTabs, type UnitInfoTab } from './UnitInfo';
import { TabBar } from '../ui/TabBar';
import { HeroFigure } from './combat/HeroFigure';
import { FIGURE_BOUNDS, type FigureBounds } from '../../content/figureBounds';
import { BODY_HEIGHT, BODY_WIDTH, figureAspect } from '../../lib/heroFigure';
import { cssVars } from '../../lib/cssVars';
import { Glyph } from '../ui/Glyph';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { ThemeSpeaker } from './ThemeSpeaker';
import { MapViewDialog, type MapView } from './MapViewDialog';
import { SectionHeading } from './SectionHeading';
import { PileDialog } from './combat/PileDialog';
import { createCombatant } from '../../../shared/game/combatant';
import { PLAYER_MAX_HP } from '../../../shared/game/rules';
import type { ThemePreviewControls } from '../../hooks/useThemePreview';
import {
  groupScenariosByUnitType,
  groupUnitsByUnitType,
  unitRankGroups,
  scenarioTier,
  soloUnitScenario,
  soloUnitSummary,
  type SandboxScenario,
} from '../../../shared/game/sandbox';
import {
  SANDBOX_DECKS,
  SANDBOX_DECKSETS,
  SANDBOX_ELEMENTAL_DECKSETS,
  sandboxDeckCards,
  trainingDeckCards,
  type SandboxDeckId,
  type CustomTrainingDeck,
} from '../../../shared/game/sandboxDecks';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { UnitPowerBadge } from './UnitPowerBadge';
import { campaignPreviewsOf } from '../../../shared/game/campaignUnitPreview';
import { CAMPAIGN_REGION_NAMES } from '../../../shared/game/regionBalance';
import { useIsAdmin } from '../../lib/adminRole';
import { LockedPreview } from '../ui/LockedPreview';

// --- TYPES ---
type PickerTab = 'scenarios' | 'units' | 'decks' | 'map';

/** One entry in either tab; nameClass colours the name (scenario tier). */
type PickerEntry = { id: string; name: string; blurb?: string; nameClass?: string };

/** One headed section of either tab: a unit type, or Stationary on Units. */
type PickerSection = { id: string; label: string; scenarios: readonly SandboxScenario[]; ranks?: readonly PickerSection[] };

// --- CONSTANTS ---
const PICKER_TABS: readonly PickerTab[] = ['scenarios', 'units', 'decks', 'map'];
const TAB_LABELS: Record<PickerTab, string> = {
  scenarios: 'Scenarios',
  units: 'Units',
  decks: 'Decks',
  map: 'Map',
};


/** Scenarios in unit type sections; the catalog is static, so group once. */
const SCENARIO_GROUPS: readonly PickerSection[] = groupScenariosByUnitType().map((group) => ({
  ...group,
  id: group.unitType,
}));
/** Every unit as a one-on-one scenario, in the same unit type sections. */
const UNIT_GROUPS: readonly PickerSection[] = groupUnitsByUnitType().map((group) => ({
  ...group,
  scenarios: [],
  ranks: group.id === 'summons' || group.id === 'stationary'
    ? [{ id: group.id, label: '', scenarios: group.heroIds.map(soloUnitScenario) }]
    : unitRankGroups(group.heroIds).map(({ rank, label, heroIds }) => ({ id: rank, label, scenarios: heroIds.map(soloUnitScenario) })),
}));

// --- UNLOCKS ---
/** How to unlock each kind of locked tile (the padlock's tooltip). */
const UNLOCK_HINTS = {
  scenario: 'Kill every unit in this scenario during a run to unlock it.',
  unit: 'Kill this unit during a run to unlock it.',
  map: 'Visit this map during a run to unlock it.',
} as const;

/** The hero ids whose encounter takes place in an arena (any of them opens it). */
const arenaHeroIds = (arena: BossArena): string[] =>
  Object.entries(BOSS_ARENAS).flatMap(([heroId, entry]) => (entry?.name === arena.name ? [heroId] : []));

// --- SUBCOMPONENTS ---
const DECK_EXAMPLES: Partial<Record<SandboxDeckId, readonly CardId[]>> = {
  archerSet: ['blackArrow', 'barbedVolley', 'steadyAim'],
  meleeSet: ['twinDaggers', 'ruin', 'impale'],
  magicSet: ['frostBolt', 'forkedBolt', 'hexfire'],
  cursedSet: ['whisperHex', 'mourningCurse', 'reap'],
  guardSet: ['boneWard', 'bulwark', 'standFirm'],
  movementSet: ['retreat', 'evasiveStep', 'quickFootwork'],
  imbueSet: ['keenEdge', 'emberRune', 'wardRune'],
  otherSet: ['antidote', 'swiftTonic', 'gravePact'],
  fireSet: ['emberArrow', 'sear', 'hexfire'],
  frostSet: ['rimeArrow', 'rimeSlash', 'frostBolt'],
  lightningSet: ['stormArrow', 'serratedSlash', 'forkedBolt'],
  healingSet: ['siphonArrow', 'drain', 'siphonBolt'],
  stackedBuffs: ['sap', 'bulwark', 'instinct'],
  all: ['twinDaggers', 'frostBolt', 'boneWard'],
  newCards: newestCardIds(3),
  lightning: ['forkedBolt', 'staticCharge', 'overcharge'],
  hex: ['whisperHex', 'mourningCurse', 'chainsOfGrief'],
  fire: ['sear', 'emberRune', 'hexfire'],
  poison: ['venomDart', 'venomCoat', 'rainOfThorns'],
  bleed: ['hemorrhage', 'reapingCuts', 'barbedVolley'],
  afflictions: ['frostBolt', 'sapStrength', 'vexingWord'],
  sharp: ['twinDaggers', 'flurry', 'serratedSlash'],
  blunt: ['decimate', 'hurlAside', 'backhand'],
  range: ['blackArrow', 'retreatingShot', 'wildVolley'],
  movement: ['evasiveStep', 'forcePush', 'beckon'],
  defense: ['boneWard', 'spikedGuard', 'plateArmor'],
};

const DECK_PREVIEW_PLAYER = createCombatant(PLAYER_MAX_HP, PLAYER_MAX_HP);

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

/**
 * One hero in a lineup preview; a measured boss is fitted to the card.
 * Given an action (the unit info showcase), the lead sways like it does
 * in the arena and plays that move.
 */
const PreviewFigure = ({ heroId, isLead, action }: { heroId: HeroId; isLead: boolean; action?: HeroAction | null | undefined }) => {
  const bounds = isLead ? FIGURE_BOUNDS[heroId] : undefined;
  const size = bounds?.size ?? drawSizeOf({ heroId });
  const figure = <HeroFigure heroId={heroId} size={size} action={action ?? null} />;
  return (
    <span
      className={bounds ? 'training-portrait' : isLead ? 'training-figure training-figure-lead' : 'training-figure'}
      style={bounds ? portraitStyle(bounds) : cssVars({ '--training-aspect': figureAspect(size) })}
    >
      {action === undefined ? figure : <span className="block h-full w-full origin-bottom animate-hero-sway">{figure}</span>}
    </span>
  );
};

const ScenarioPreview = ({
  scenario,
  terrain,
  action,
}: {
  scenario: SandboxScenario;
  terrain: string | undefined;
  /** The lead's move playing now (unit info showcase); undefined: still. */
  action?: HeroAction | null | undefined;
}) => (
  <span className="training-art training-lineup" data-portrait-preview={action === undefined ? undefined : true} aria-hidden="true">
    <ProgressiveImg alt="" src={terrain} />
    {(FEATURED_HEROES[scenario.id] ?? scenario.heroIds.slice(0, 3)).map(
      (heroId, i) => (
        <PreviewFigure heroId={heroId} isLead={i === 0} action={i === 0 ? action : undefined} key={i} />
      )
    )}
  </span>
);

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
          <span className="training-card-name">{card.name}</span>
        </span>
      );
    })}
  </span>
);

/** One entry: its name and a line on what it tests; lit when active. */
const EntryButton = ({
  entry,
  preview,
  isActive,
  onPick,
  badge,
}: {
  entry: PickerEntry;
  preview: ReactNode;
  isActive: boolean;
  onPick: () => void;
  /** Shown to the right of the name (the admin power level). */
  badge?: ReactNode;
}) => (
  <button
    type="button"
    onClick={onPick}
    aria-pressed={isActive}
    className="training-entry"
  >
    {preview}
    <span className="training-entry-copy">
      <span className="training-entry-name">
        <span className={`font-display text-sm font-black ${entry.nameClass ?? 'text-ink'}`}>
          {entry.name}
        </span>
        {badge}
      </span>
      {entry.blurb && (
        <span className="text-[11px] leading-tight text-ink/70">
          {entry.blurb}
        </span>
      )}
    </span>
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
  onFight: (storyMight?: number) => void;
  onBack: () => void;
}) => {
  const [heroId] = scenario.heroIds;
  // Sprite opens first.
  const [tab, setTab] = useState<UnitInfoTab>('sprite');
  const isUnitInfo = showMoves && heroId !== undefined;
  const isSoloUnit = heroId !== undefined && scenario.id.startsWith('unit:');
  const campaign = isSoloUnit ? campaignPreviewsOf(heroId) : [];
  const [picked, pickEncounter] = useState(0);
  const preview = campaign[picked];
  const might = preview?.might;
  const isAdmin = useIsAdmin();
  const summary = isSoloUnit ? soloUnitSummary(heroId, might) : scenario.blurb;
  const context = isSoloUnit && <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
    {campaign.length > 1 ? <select aria-label="Unit encounter" value={picked}
      onChange={event => pickEncounter(Number(event.target.value))}
      className="max-w-full rounded border border-current/30 bg-surface px-2 py-1 text-current">
      {campaign.map((entry, index) => <option key={entry.label} value={index}>{entry.label}</option>)}
    </select> : <span>{preview?.label ?? 'Base training'}</span>}
    {isAdmin && <UnitPowerBadge heroId={heroId} might={might} encounter={preview?.label} />}
  </div>;
  // A unit's info pins its blurb and tabs on top; only the tab's view scrolls.
  return (
    <ConfirmDialog
      title={(showMoves ? '' : 'Fight ') + scenario.name + (showMoves ? '' : '?')}
      header={isUnitInfo && <>{summary}{context}<UnitInfoTabs tab={tab} onTab={setTab} /></>}
      confirmLabel="Fight"
      cancelLabel={showMoves ? 'Close' : 'Not now'}
      onConfirm={() => onFight(might)}
      onCancel={onBack}
    >
      {isUnitInfo
        ? <UnitInfoPanel heroId={heroId} tab={tab} might={might} renderSprite={(action) => <ScenarioPreview scenario={scenario} terrain={terrain} action={action} />} />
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
const InfoButton = ({ name, onInfo, label = 'Attacks' }: { name: string; onInfo: MouseEventHandler<HTMLButtonElement>; label?: string }) => (
  <button type="button" className="training-info" aria-label={label + ' of ' + name} title={label} aria-haspopup="dialog" onClick={onInfo}>
    i
  </button>
);

/** Scenarios under unit type headings; a tap asks to fight first. */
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
  groups.map((group) => (
    <Fragment key={group.id}>
      <SectionHeading>{group.label}</SectionHeading>
      {(group.ranks ?? [group]).map(rank => <Fragment key={rank.id}>
        {group.ranks && rank.label && <h3 className="col-span-full text-xs text-ink/75">{rank.label}</h3>}
        {rank.scenarios.map((scenario) => (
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
      </Fragment>)}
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
  const showsPower = isAdmin && isUnit && heroId !== undefined;
  const preview = isUnit && heroId !== undefined ? campaignPreviewsOf(heroId)[0] : undefined;
  const blurb = preview && heroId !== undefined ? soloUnitSummary(heroId, preview.might) + ' · ' + CAMPAIGN_REGION_NAMES[preview.region] : scenario.blurb;
  const card = (
    <EntryButton
      entry={{ ...scenario, blurb, nameClass: TIER_NAME_CLASS[tier] }}
      badge={showsPower && <UnitPowerBadge heroId={heroId} might={preview?.might} encounter={preview?.label} />}
      preview={
        <ScenarioPreview scenario={scenario} terrain={arena?.image ?? MAP_IMAGES[terrainIndex]} />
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

type ViewedDeck = { name: string; cards: readonly CardId[]; battleCards?: readonly CardId[]; opener: HTMLButtonElement };

/** Reuses the same presets and custom deck tiles in setup and in combat. */
const TrainingDeckEntries = ({
  access, deckId, customDecks, activeCustomId, onPickDeck, onPickCustom, onView, onEdit,
}: DeckChoiceProps & { onView: (deck: ViewedDeck) => void; onEdit?: (id: string) => void }) => (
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
    {/* Presets keep their existing admin-only training access. */}
    {!isLimited(access) && [
      { label: 'Card decksets', decks: SANDBOX_DECKSETS, catalog: true },
      { label: 'Elemental decksets', decks: SANDBOX_ELEMENTAL_DECKSETS, catalog: true },
      { label: 'Practice decks', decks: SANDBOX_DECKS.filter(deck => !SANDBOX_DECKSETS.includes(deck) && !SANDBOX_ELEMENTAL_DECKSETS.includes(deck)), catalog: false },
    ].map(({ label, decks, catalog }) => (
      <Fragment key={label}>
        <SectionHeading>{label}</SectionHeading>
        {decks.map(deck => {
          const cards = sandboxDeckCards(deck.id);
          const battleCards = catalog ? trainingDeckCards(deck.id) : cards;
          return <div className="training-custom-tile" key={deck.id}>
            <EntryButton
              entry={catalog ? { ...deck, blurb: battleCards.length + '-card build · ' + cards.filter(id => getCard(id).rarity !== 'basic').length + ' reward cards. ' + deck.blurb } : deck}
              preview={<DeckPreview cards={DECK_EXAMPLES[deck.id] ?? cards.slice(0, 3)} />}
              isActive={!activeCustomId && deck.id === deckId}
              onPick={() => onPickDeck(deck.id)}
            />
            <InfoButton name={deck.name} label="View cards" onInfo={event => onView({ name: deck.name, cards, ...(catalog && { battleCards }), opener: event.currentTarget })} />
          </div>;
        })}
      </Fragment>
    ))}
  </>
);

/** Chooses a new deck without going through the arena or scenario tabs. */
export const TrainingDeckDialog = ({
  deck, onClose, ...choices
}: DeckChoiceProps & { deck: readonly CardId[]; onClose: () => void }) => {
  const [viewedDeck, setViewedDeck] = useState<Omit<ViewedDeck, 'opener'> | null>(null);
  if (viewedDeck) return (
    <PileDialog pile="deck" cards={viewedDeck.cards} battleCards={viewedDeck.battleCards} titleOverride={viewedDeck.name} attacker={DECK_PREVIEW_PLAYER}
      usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setViewedDeck(null)} />
  );
  return (
    <ModalDialog title="Change Deck" isWide onDismiss={onClose} actions={<Button variant="menu" onClick={onClose}>Close</Button>}>
      <div className="training-entries" data-training-tab="decks">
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
  onPickScenario: (scenario: SandboxScenario, storyMight?: number) => void;
  onPickDeck: (deckId: SandboxDeckId) => void;
  /** Plays a boss arena's theme from the speaker on its card. */
  themePreview: ThemePreviewControls;
}) => {
  const [tab, setTab] = useState<PickerTab>('scenarios');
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

  // Closing the menu (resume, pause toggle) ends any theme preview.
  const stopPreview = themePreview.stop;
  useEffect(() => stopPreview, [stopPreview]);
  return (
    <>
    <div inert={viewedDeck !== null}>{renderHeader(() => { setTab('decks'); setEditing(''); })}</div>
    <section className="training-picker">
      <div inert={viewedDeck !== null}><TabBar ids={PICKER_TABS} labels={TAB_LABELS} tab={tab} onTab={setTab} /></div>
      {pending && (
        <FightPrompt
          scenario={pending}
          showMoves={isShowingMoves}
          terrain={bossArenaOf(pending.heroIds)?.image ?? MAP_IMAGES[terrainIndex]}
          onFight={(might) => { setPending(null); onPickScenario(pending, might); }}
          onBack={() => setPending(null)}
        />
      )}
      {viewedMap && (
        <MapViewDialog view={viewedMap} themePreview={themePreview} onClose={() => setViewedMap(null)} />
      )}
      {viewedDeck && (
        <PileDialog pile="deck" cards={viewedDeck.cards} battleCards={viewedDeck.battleCards} titleOverride={viewedDeck.name} attacker={DECK_PREVIEW_PLAYER}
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
        {tab === 'scenarios' || tab === 'units' ? (
          <ScenarioSections
            groups={tab === 'units' ? UNIT_GROUPS : SCENARIO_GROUPS}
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
          <SectionHeading>Region maps</SectionHeading>
          {MAP_NAMES.map((name, index) => (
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
