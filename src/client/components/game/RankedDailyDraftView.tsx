// ===================================================================
// RANKED DAILY DRAFT
// The Daily Run's opening: class, 1 to 2 decksets, 10 draft rounds (3
// cards from the kept decksets plus 2 Generalized cards) with a Curse or
// Blessing and starting gear after the 5th pick. Steps live in
// useRankedDailyFlow; the server checks every pick when the run starts.
// ===================================================================

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getVolume, playSound, subscribeVolume } from '../../lib/gameAudio';
import { DECKSET_THEMES, PRIDE_THEME_URL, useMapAudio } from '../../lib/mapAudio';
import type { FeaturedDecksetId } from '../../../shared/game/decksetCatalog';
import { rankedDailyModeName } from '../../../shared/game/features';
import { RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_LEAD, RANKED_DAILY_DECKSET_MAX, RANKED_DAILY_DECKSET_TITLES, rankedDailyRulesFor, rankedDailyChoices, rankedDailyClass, type RankedDailyOffer, type RankedDailyStart } from '../../../shared/game/rankedDaily';
import { useRankedDailyFlow, type RankedDailyStep } from '../../hooks/useRankedDailyFlow';
import { playCardStash, playRarityReveal } from '../../lib/acquisitionAudio';
import { getCard } from '../../../shared/game/cards';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { CardView } from './CardView';
import { HeroFigure } from './combat/HeroFigure';
import { drawSizeOf } from '../../content/heroLooks';
import type { CardId } from '../../../shared/game/cards';
import { PileDialog } from './combat/PileDialog';
import { DECK_PREVIEW_PLAYER } from './ScenarioPicker';
import { Glyph } from '../ui/Glyph';
import { RichText } from '../ui/RichText';
import { FantasyOrnament } from '../ui/FantasyOrnament';
import { BoonSideStage, BoonStage, DecksetStage, GearStage } from './RankedDailyOpening';
import ruleArtStar from '../../assets/terrain/event-star-fragment.webp';
import ruleArtSeed from '../../assets/terrain/event-druid-seed.webp';
import ruleArtHearth from '../../assets/terrain/event-pilgrim-hearth.webp';
import ruleArtCards from '../../assets/terrain/event-card-cache.webp';
import ruleArtAltar from '../../assets/terrain/event-dark-altar.webp';
import ruleArtGates from '../../assets/terrain/castle-gates.webp';
import './endlessDraft.css';
import { rankedDailyFacts, rankedDailyTitle } from '../../../shared/game/rankedDailyName';
import { decksetShortName } from '../../../shared/game/sandboxDecks';
import './restSite.css';
import './rankedDailyOpening.css';

// --- TYPES ---
type RankedDailyDraftProps = {
  day: string;
  accountId: string | undefined;
  starting: boolean;
  /** True when this run will be today's ranked one; false for a practice replay. */
  isRanked: boolean;
  onBack: () => void;
  onBegin: (start: RankedDailyStart) => void;
};

// --- HELPERS ---
/** "Pyromancer and Frostwarden" style heading for the kept decksets. */
const themeTitle = (offer: RankedDailyOffer): string =>
  offer.decksets.map(id => RANKED_DAILY_DECKSET_TITLES[id] ?? decksetShortName(id)).join(' and ');

/** Heading for the non-draft steps. */
const STEP_TITLES: Partial<Record<RankedDailyStep, string>> = {
  decksets: `Choose 1 to ${RANKED_DAILY_DECKSET_MAX} Decksets to draft from`, boonSide: 'Curse or Blessing?', boon: 'Choose one', amulet: 'Choose 1 Amulet',
  rings: 'Choose 2 Rings', complete: 'Deck ready',
};

/** Primary button text for each step. */
const PRIMARY_LABELS: Partial<Record<RankedDailyStep, string>> = {
  decksets: 'Start drafting', draft: 'Add card', boon: 'Take it', amulet: 'Next', rings: 'Keep drafting',
};

// --- SUBCOMPONENTS ---
// --- RULE CARD ART ---
// One painting per rule, in rankedDailyRulesFor order (rank, seed, level, decksets, boon + gear, one city).
const RULE_ART: readonly string[] = [ruleArtStar, ruleArtSeed, ruleArtHearth, ruleArtCards, ruleArtAltar, ruleArtGates];

/** The mode's rules in a modal: a lead line, then one small framed card per rule with its painting on top. */
function RulesDialog({ day, onClose }: { day: string; onClose: () => void }) {
  return <ModalDialog title={rankedDailyModeName() + ' Rules'} header={RANKED_DAILY_LEAD} onDismiss={onClose}
    actions={<Button variant="menuPrimary" className="col-span-2" autoFocus onClick={onClose}>OK</Button>}>
    <ul className="daily-rule-cards">
      {rankedDailyRulesFor(day).map((rule, index) => <li key={rule} className="daily-rule-card fantasy-float">
        <FantasyOrnament />
        {RULE_ART[index] && <img src={RULE_ART[index]} alt="" aria-hidden />}
        <p className="daily-rule-text">{rule.split('\n').map(line => (
          <span className="block" key={line}><RichText text={line} /></span>
        ))}</p>
      </li>)}
    </ul>
  </ModalDialog>;
}

/** The five cards of one round; the 2 Generalized cards are last. */
function RoundChoices({ offer, drafted, selected, onSelect, onPick }: {
  offer: RankedDailyOffer; drafted: readonly CardId[]; selected: number | null; onSelect: (index: number) => void; onPick: (index: number) => void;
}) {
  const choices = rankedDailyChoices(offer, drafted);
  const shownKey = choices.join(',');
  // RARITY REVEAL: a round offering an Epic or Legendary card plays its sting once when it appears (Sam, 2026-12-08).
  useEffect(() => { playRarityReveal(shownKey.split(',').map(id => getCard(id as CardId).rarity)); }, [shownKey]);
  return <div className="endless-draft-offers daily-offers" data-expanded data-tooltip-size="large" aria-label={themeTitle(offer) + ' and 2 Generalized cards'}>
    {/* Capped cards are already swapped for a Movement, Guard or Utility card. */}
    {choices.map((id, index) => <CardView key={id + index} cardId={id} selected={index === selected}
      onClick={() => onSelect(index)} onDoubleClick={() => onPick(index)} />)}
  </div>;
}

/** The body of whichever step is open. */
function StepBody({ day, flow, onHoverDeckset }: { day: string; flow: ReturnType<typeof useRankedDailyFlow>; onHoverDeckset: (deckset: FeaturedDecksetId | undefined) => void }) {
  switch (flow.step) {
    case 'decksets': return <DecksetStage day={day} refreshOrder={flow.refreshOrder} chosen={flow.chosenSlots} onToggle={slot => { playSound('equip', 1, .6); flow.toggleSlot(slot); }} onHover={onHoverDeckset} onRefresh={flow.refreshSlot} />;
    case 'draft': return flow.offer ? <RoundChoices offer={flow.offer} drafted={flow.drafted} selected={flow.selected} onSelect={index => { playSound('cardClick', 1, .5); flow.setSelected(index); }} onPick={index => { playCardStash(); flow.pickCard(index); }} /> : null;
    case 'boonSide': return <BoonSideStage onSide={side => { playSound('equip', 1, .6); flow.chooseSide(side); }} />;
    case 'boon': return <BoonStage offers={flow.boonOffers} selected={flow.boonPick} onSelect={pick => { playSound('equip', 1, .6); flow.setBoonPick(pick); }} />;
    case 'amulet': return <GearStage ids={flow.gear.amulets} chosen={flow.amulet} onToggle={flow.toggleAmulet} />;
    case 'rings': return <GearStage ids={flow.gear.rings} chosen={flow.rings} onToggle={flow.toggleRing} />;
    default: return null;
  }
}

// --- COMPONENT ---
// --- READY CARD ---
/** The finished-deck screen: a framed card with art, the pick count and the Begin / Bring a Card buttons. */
function ReadyCard({ day, decksets, children }: { day: string; decksets: readonly FeaturedDecksetId[]; children: ReactNode }) {
  const { region, boss, bossId } = rankedDailyFacts(day);
  // What today's run holds: the same for every player on the post.
  const facts: [string, string][] = [
    ['Region', region], ['Region Boss', boss],
    ['Decksets', decksets.map(id => RANKED_DAILY_DECKSET_TITLES[id] ?? decksetShortName(id)).join(', ')], ['Fights', '10, one city'],
  ];
  return <section className="daily-ready-card fantasy-float" aria-labelledby="ranked-daily-title">
    <FantasyOrnament />
    {/* The day's final boss in front of the gates, with the area and boss names under it (Sam, 2026-12-08). */}
    <div className="boss-respite-art daily-ready-art" role="img" aria-label={boss + ' awaits'}>
      <img className="encounter-image" src={ruleArtGates} alt="" />
      <div className="boss-respite-art__portrait" aria-hidden="true"><HeroFigure heroId={bossId} size={drawSizeOf({ heroId: bossId })} /></div>
    </div>
    <h1 id="ranked-daily-title" className="!text-ink">{rankedDailyTitle(day)}</h1>
    <p className="daily-ready-sub">{region} · {boss}</p>
    <dl className="daily-ready-facts">{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
    <div className="daily-ready-actions">{children}</div>
  </section>;
}

/** Runs the opening steps, then Begin; Back leaves without spending the day's attempt. */
export function RankedDailyDraftView({ day, starting, isRanked, onBack, onBegin }: RankedDailyDraftProps) {
  const starter = rankedDailyClass(day);
  const flow = useRankedDailyFlow(day);
  // RARITY REVEAL for the amulet and ring shelves, once per step.
  const gearShown = flow.step === 'amulet' ? flow.gear.amulets : flow.step === 'rings' ? flow.gear.rings : undefined;
  useEffect(() => { if (gearShown) playRarityReveal(gearShown.map(id => equipmentItem(id)?.rarity)); }, [flow.step]); // eslint-disable-line react-hooks/exhaustive-deps
  // DRAFT MUSIC: each round plays its deckset's theme; other steps play Birch Grove, the Endless draft track (Sam, 2026-12-08).
  const [hoveredDeckset, setHoveredDeckset] = useState<FeaturedDecksetId>();
  const themeDeckset = (flow.step === 'decksets' ? hoveredDeckset : undefined) ?? flow.offer?.decksets[0] ?? flow.decksets[0];
  const musicVolume = useSyncExternalStore(subscribeVolume, () => getVolume('music'));
  // Before the battle (the Deck ready card) Pride's theme plays (Sam, 2026-12-08).
  const isReady = flow.step === 'complete';
  useMapAudio({ mapId: isReady ? 'Monastery' : (themeDeckset && DECKSET_THEMES[themeDeckset]) ?? 'Birch Grove', active: true, bossActive: false,
    musicOverride: isReady ? PRIDE_THEME_URL : undefined, musicVolume: musicVolume / 100, sfxVolume: 0 });
  const [showDrafted, setShowDrafted] = useState(false);
  // The rules open once on entry; the Rules button brings them back.
  const [showRules, setShowRules] = useState(true);
  const { step } = flow;
  const isComplete = step === 'complete';
  const isDrafting = flow.picks.length > 0 || step === 'draft';

  const primaryLabel = isComplete ? (starting ? 'Starting…' : 'Begin ' + rankedDailyModeName()) : PRIMARY_LABELS[step];
  /** Begin sends the whole opening to the server; any other step moves on. */
  const onPrimary = () => {
    if (isComplete) onBegin(flow.startRequest(starter, []));
    else { if (step === 'draft') playCardStash(); flow.advance(); }
  };
  const title = step === 'draft' && flow.offer ? themeTitle(flow.offer) : STEP_TITLES[step];

  const actions = <>
      {primaryLabel && <Button variant="menuPrimary" disabled={starting || !flow.canAdvance} onClick={onPrimary}>{primaryLabel}</Button>}
      {/* Back only on the first (deckset) step (Sam, 2026-12-08); after that the steps only go forward. */}
      {step === 'decksets' && <Button variant="menu" disabled={starting} onClick={onBack}>Back</Button>}
    </>;
  return <main className="run-results results-layout endless-draft daily-draft" data-stage={step} aria-labelledby="ranked-daily-title">
    {!isComplete && <header>
      <h1 id="ranked-daily-title" className="text-center !text-ink">{title}</h1>
      {isDrafting && <p className="draft-progress font-display text-base font-bold text-accent" aria-live="polite">
        {flow.picks.length} / {RANKED_DAILY_DRAFT_ROUNDS} picks
      </p>}
    </header>}
    {/* Drafted cards: a bare deck icon + count in the top-right corner (Sam, 2026-12-08). */}
    {isDrafting && <button type="button" className="daily-drafted-button" aria-haspopup="dialog" disabled={flow.drafted.length === 0}
          aria-label={'View drafted cards (' + flow.drafted.length + ')'} title="Drafted cards" onClick={() => setShowDrafted(true)}>
          <Glyph name="deck" className="size-4" />{flow.drafted.length}
        </button>}
    {/* Ranked or practice, on the same line as the rules "?" (Sam, 2026-12-08). */}
    <p className="daily-run-kind" data-ranked={isRanked || undefined}>{isRanked ? 'Ranked Run' : 'Practice Run'}</p>
    {/* Rules live behind a "?" in the top-right corner (Sam, 2026-12-08). */}
    {step === 'decksets' && <button type="button" className="daily-rules-button" aria-haspopup="dialog" aria-label="Rules" title="Rules" onClick={() => setShowRules(true)}>?</button>}
    {step === 'decksets' && showRules && <RulesDialog day={day} onClose={() => setShowRules(false)} />}
    <StepBody day={day} flow={flow} onHoverDeckset={setHoveredDeckset} />
    {isComplete ? <ReadyCard day={day} decksets={flow.decksets}>{actions}</ReadyCard>
      : <div className="results-actions draft-primary daily-actions-row">{actions}</div>}
    {showDrafted && <PileDialog pile="deck" cards={flow.drafted} showCardPower={false} preserveOrder titleOverride="Drafted cards"
      attacker={DECK_PREVIEW_PLAYER} usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setShowDrafted(false)} />}
  </main>;
}
