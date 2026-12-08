// ===================================================================
// RANKED DAILY DRAFT
// The Daily Run's opening: class, 1 to 3 decksets, 10 draft rounds (3
// cards from the kept decksets plus 1 general card) with a Curse or
// Blessing and starting gear after the 5th pick. Steps live in
// useRankedDailyFlow; the server checks every pick when the run starts.
// ===================================================================

import { useState } from 'react';
import { rankedDailyModeName } from '../../../shared/game/features';
import { RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_LEAD, RANKED_DAILY_RULES, rankedDailyChoices, type RankedDailyOffer, type RankedDailyStart } from '../../../shared/game/rankedDaily';
import { decksetShortName } from '../../../shared/game/sandboxDecks';
import { starterDeck, starterNames, type StarterName } from '../../../shared/game/starters';
import { useCarryBag } from '../../hooks/useCarryBag';
import { useRankedDailyFlow, type RankedDailyStep } from '../../hooks/useRankedDailyFlow';
import { playCardStash } from '../../lib/acquisitionAudio';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { TabBar } from '../ui/TabBar';
import { CardView } from './CardView';
import { CarryBagDialog } from './CarryBagDialog';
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
import './rankedDailyOpening.css';

// --- TYPES ---
type RankedDailyDraftProps = {
  day: string;
  accountId: string | undefined;
  starting: boolean;
  onBack: () => void;
  onBegin: (start: RankedDailyStart) => void;
};

// --- HELPERS ---
/** "Fire and Frost Decksets" style heading for the kept decksets. */
const themeTitle = (offer: RankedDailyOffer): string =>
  offer.decksets.map(decksetShortName).join(' and ') + (offer.decksets.length > 1 ? ' Decksets' : ' Deckset');

/** Heading for the non-draft steps. */
const STEP_TITLES: Partial<Record<RankedDailyStep, string>> = {
  decksets: 'Choose 1 to 3 Decksets to draft from', boonSide: 'Curse or Blessing?', boon: 'Choose one', amulet: 'Choose 1 Amulet',
  rings: 'Choose 2 Rings', complete: 'Deck ready',
};

/** Primary button text for each step. */
const PRIMARY_LABELS: Partial<Record<RankedDailyStep, string>> = {
  decksets: 'Start drafting', draft: 'Add card', boon: 'Take it', amulet: 'Next', rings: 'Keep drafting',
};

// --- SUBCOMPONENTS ---
// --- RULE CARD ART ---
// One painting per rule, in RANKED_DAILY_RULES order (rank, seed, level, decksets, boon + gear, one city).
const RULE_ART: readonly string[] = [ruleArtStar, ruleArtSeed, ruleArtHearth, ruleArtCards, ruleArtAltar, ruleArtGates];

/** The mode's rules in a modal: a lead line, then one small framed card per rule with its painting on top. */
function RulesDialog({ onClose }: { onClose: () => void }) {
  return <ModalDialog title={rankedDailyModeName() + ' Rules'} header={RANKED_DAILY_LEAD} onDismiss={onClose}
    actions={<Button variant="menuPrimary" className="col-span-2" autoFocus onClick={onClose}>OK</Button>}>
    <ul className="daily-rule-cards">
      {RANKED_DAILY_RULES.map((rule, index) => <li key={rule} className="daily-rule-card fantasy-float">
        <FantasyOrnament />
        {RULE_ART[index] && <img src={RULE_ART[index]} alt="" aria-hidden />}
        <p className="daily-rule-text"><RichText text={rule} /></p>
      </li>)}
    </ul>
  </ModalDialog>;
}

/** Class tabs plus a button that reopens the rules, shown before the first pick. */
function ClassStage({ starter, onStarter, onRules }: { starter: StarterName; onStarter: (name: StarterName) => void; onRules: () => void }) {
  return <section className="mx-auto flex w-full max-w-md flex-col items-center gap-2" aria-label="Choose a class">
    <TabBar ids={starterNames} labels={{ Warrior: 'Warrior', Mage: 'Mage', Hexer: 'Hexer', Archer: 'Archer' }} tab={starter} onTab={onStarter} />
    <Button variant="menu" aria-haspopup="dialog" onClick={onRules}>Rules</Button>
  </section>;
}

/** The four cards of one round; the general card is the last one. */
function RoundChoices({ offer, selected, onSelect, onPick }: {
  offer: RankedDailyOffer; selected: number | null; onSelect: (index: number) => void; onPick: (index: number) => void;
}) {
  return <div className="endless-draft-offers daily-offers" data-expanded data-tooltip-size="large" aria-label={themeTitle(offer) + ' and 1 general card'}>
    {rankedDailyChoices(offer).map((id, index) => <CardView key={id + index} cardId={id} selected={index === selected}
      onClick={() => onSelect(index)} onDoubleClick={() => onPick(index)} />)}
  </div>;
}

/** The body of whichever step is open. */
function StepBody({ day, flow }: { day: string; flow: ReturnType<typeof useRankedDailyFlow> }) {
  switch (flow.step) {
    case 'decksets': return <DecksetStage day={day} refreshes={flow.refreshes} chosen={flow.chosenSlots} onToggle={flow.toggleSlot} onRefresh={flow.refreshSlot} />;
    case 'draft': return flow.offer ? <RoundChoices offer={flow.offer} selected={flow.selected} onSelect={flow.setSelected} onPick={index => { playCardStash(); flow.pickCard(index); }} /> : null;
    case 'boonSide': return <BoonSideStage onSide={flow.chooseSide} />;
    case 'boon': return <BoonStage offers={flow.boonOffers} selected={flow.boonPick} onSelect={flow.setBoonPick} />;
    case 'amulet': return <GearStage ids={flow.gear.amulets} chosen={flow.amulet} onToggle={flow.toggleAmulet} />;
    case 'rings': return <GearStage ids={flow.gear.rings} chosen={flow.rings} onToggle={flow.toggleRing} />;
    default: return null;
  }
}

// --- COMPONENT ---
/** Runs the opening steps, then Begin; Back leaves without spending the day's attempt. */
export function RankedDailyDraftView({ day, accountId, starting, onBack, onBegin }: RankedDailyDraftProps) {
  const [starter, setStarter] = useState<StarterName>('Warrior');
  const flow = useRankedDailyFlow(day);
  const bag = useCarryBag(accountId, [...starterDeck(starter), ...flow.drafted]);
  const [showBag, setShowBag] = useState(false);
  const [showDrafted, setShowDrafted] = useState(false);
  // The rules open once on entry; the Rules button brings them back.
  const [showRules, setShowRules] = useState(true);
  const { step } = flow;
  const isComplete = step === 'complete';
  const isDrafting = flow.picks.length > 0 || step === 'draft';

  const primaryLabel = isComplete ? (starting ? 'Starting…' : 'Begin ' + rankedDailyModeName()) : PRIMARY_LABELS[step];
  /** Begin sends the whole opening to the server; any other step moves on. */
  const onPrimary = () => {
    if (isComplete) onBegin(flow.startRequest(starter, bag.selected.map(card => card.id)));
    else { if (step === 'draft') playCardStash(); flow.advance(); }
  };
  const title = step === 'draft' && flow.offer ? themeTitle(flow.offer) : STEP_TITLES[step];

  return <main className="run-results results-layout endless-draft" aria-labelledby="ranked-daily-title">
    <header>
      <h1 id="ranked-daily-title" className="text-center">{title}</h1>
      {isDrafting && <p className="draft-progress font-display text-base font-bold text-accent" aria-live="polite">
        {starter} · {flow.picks.length} / {RANKED_DAILY_DRAFT_ROUNDS} picks
        <button type="button" className="daily-drafted-button" aria-haspopup="dialog" disabled={flow.drafted.length === 0}
          aria-label={'View drafted cards (' + flow.drafted.length + ')'} title="Drafted cards" onClick={() => setShowDrafted(true)}>
          <Glyph name="deck" className="size-4" />{flow.drafted.length}
        </button>
      </p>}
    </header>
    {step === 'decksets' && <ClassStage starter={starter} onStarter={setStarter} onRules={() => setShowRules(true)} />}
    {step === 'decksets' && showRules && <RulesDialog onClose={() => setShowRules(false)} />}
    <StepBody day={day} flow={flow} />
    <div className="results-actions draft-primary daily-actions-row">
      {primaryLabel && <Button variant="menuPrimary" disabled={starting || !flow.canAdvance} onClick={onPrimary}>{primaryLabel}</Button>}
      {isComplete && <Button variant="menu" disabled={starting} aria-haspopup="dialog" onClick={() => setShowBag(true)}>
        Bring a Card{bag.selected.length > 0 ? ' (' + bag.selected.length + '/' + bag.capacity + ')' : ''}</Button>}
      {/* Back only on the first (deckset) step (Sam, 2026-12-08); after that the steps only go forward. */}
      {step === 'decksets' && <Button variant="menu" disabled={starting} onClick={onBack}>Back</Button>}
    </div>
    {showBag && <CarryBagDialog cards={bag.cards} starter={[...starterDeck(starter), ...flow.drafted]} capacity={bag.capacity} selected={bag.selected}
      onPack={bag.pack} onRemove={bag.remove} onClose={() => setShowBag(false)} />}
    {showDrafted && <PileDialog pile="deck" cards={flow.drafted} showCardPower={false} preserveOrder titleOverride="Drafted cards"
      attacker={DECK_PREVIEW_PLAYER} usesSpent={{}} killsThisTurn={0} focusCloseOnOpen onClose={() => setShowDrafted(false)} />}
  </main>;
}
