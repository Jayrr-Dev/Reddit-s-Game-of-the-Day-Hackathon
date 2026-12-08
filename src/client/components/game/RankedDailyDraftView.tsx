// ===================================================================
// RANKED DAILY DRAFT
// The Daily Run's draft: pick a class, then 10 thematic rounds (3 cards
// from 1 or 2 decksets plus 1 general card). Every player sees the same
// offers; the server checks the picks again when the run starts.
// ===================================================================

import { useState } from 'react';
import { rankedDailyModeName } from '../../../shared/game/features';
import { RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_LEAD, RANKED_DAILY_RULES, rankedDailyChoices, rankedDailyOffers, type RankedDailyOffer } from '../../../shared/game/rankedDaily';
import { decksetShortName } from '../../../shared/game/sandboxDecks';
import { starterDeck, starterNames, type StarterName } from '../../../shared/game/starters';
import { useCarryBag } from '../../hooks/useCarryBag';
import { playCardStash } from '../../lib/acquisitionAudio';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { TabBar } from '../ui/TabBar';
import { CardView } from './CardView';
import { CarryBagDialog } from './CarryBagDialog';
import { DraftedCardRow } from './DraftedCardRow';
import './endlessDraft.css';

// --- TYPES ---
type RankedDailyDraftProps = {
  day: string;
  accountId: string | undefined;
  starting: boolean;
  onBack: () => void;
  onBegin: (starter: StarterName, picks: number[], bringCards: string[]) => void;
};

// --- HELPERS ---
/** "Fire and Frost Decksets" style heading for a round's themes. */
const themeTitle = (offer: RankedDailyOffer): string =>
  offer.decksets.map(decksetShortName).join(' and ') + (offer.decksets.length > 1 ? ' Decksets' : ' Deckset');

// --- SUBCOMPONENTS ---
/** The mode's rules in a modal: a lead line, the bullets, and one OK button. */
function RulesDialog({ onClose }: { onClose: () => void }) {
  return <ModalDialog title={rankedDailyModeName() + ' Rules'} onDismiss={onClose}
    actions={<Button variant="menuPrimary" className="col-span-2" autoFocus onClick={onClose}>OK</Button>}>
    <p className="mb-3 text-ink">{RANKED_DAILY_LEAD}</p>
    <ul className="flex list-disc flex-col gap-1.5 pl-5 text-left leading-snug">
      {RANKED_DAILY_RULES.map(rule => <li key={rule}>{rule}</li>)}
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
  return <div className="endless-draft-offers" data-expanded data-tooltip-size="large" aria-label={themeTitle(offer) + ' and 1 general card'}>
    {rankedDailyChoices(offer).map((id, index) => <CardView key={id + index} cardId={id} selected={index === selected}
      onClick={() => onSelect(index)} onDoubleClick={() => onPick(index)} />)}
  </div>;
}

// --- COMPONENT ---
/** Class, then one pick per round, then Begin; Back leaves without spending the day's attempt. */
export function RankedDailyDraftView({ day, accountId, starting, onBack, onBegin }: RankedDailyDraftProps) {
  const [starter, setStarter] = useState<StarterName>('Warrior');
  const [picks, setPicks] = useState<number[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const round = picks?.length ?? 0;
  const isComplete = round === RANKED_DAILY_DRAFT_ROUNDS;
  const offer = picks && !isComplete ? rankedDailyOffers(day, round) : undefined;
  const drafted = (picks ?? []).map((pick, index) => rankedDailyChoices(rankedDailyOffers(day, index))[pick]!);
  const bag = useCarryBag(accountId, [...starterDeck(starter), ...drafted]);
  const [showBag, setShowBag] = useState(false);
  // The rules open once on entry; the Rules button brings them back.
  const [showRules, setShowRules] = useState(true);

  /** Adds the chosen card and moves to the next round. */
  const pick = (index: number | null) => {
    if (index === null || !picks) return;
    playCardStash();
    setPicks([...picks, index]);
    setSelected(null);
  };
  const primaryLabel = !picks ? 'Draft as ' + starter : isComplete ? (starting ? 'Starting…' : 'Begin ' + rankedDailyModeName()) : 'Add card';
  const onPrimary = () => {
    if (!picks) setPicks([]);
    else if (isComplete) onBegin(starter, picks, bag.selected.map(card => card.id));
    else pick(selected);
  };

  return <main className="run-results results-layout endless-draft" aria-labelledby="ranked-daily-title">
    <header>
      <h1 id="ranked-daily-title">{!picks ? rankedDailyModeName() : isComplete ? 'Deck ready' : themeTitle(offer!)}</h1>
      {picks && <p className="draft-progress font-display text-base font-bold text-accent" aria-live="polite">
        {starter} · {round} / {RANKED_DAILY_DRAFT_ROUNDS} picks + 10 basic cards
      </p>}
    </header>
    {!picks && <ClassStage starter={starter} onStarter={setStarter} onRules={() => setShowRules(true)} />}
    {!picks && showRules && <RulesDialog onClose={() => setShowRules(false)} />}
    {offer && <RoundChoices offer={offer} selected={selected} onSelect={setSelected} onPick={pick} />}
    <div className="results-actions draft-primary">
      <Button variant="menuPrimary" disabled={starting || (!!offer && selected === null)} onClick={onPrimary}>{primaryLabel}</Button>
      {isComplete && <Button variant="menu" disabled={starting} aria-haspopup="dialog" onClick={() => setShowBag(true)}>
        Bring a Card{bag.selected.length > 0 ? ' (' + bag.selected.length + '/' + bag.capacity + ')' : ''}</Button>}
      <Button variant="menu" disabled={starting} onClick={onBack}>Back</Button>
    </div>
    {showBag && <CarryBagDialog cards={bag.cards} starter={[...starterDeck(starter), ...drafted]} capacity={bag.capacity} selected={bag.selected}
      onPack={bag.pack} onRemove={bag.remove} onClose={() => setShowBag(false)} />}
    {picks && <DraftedCardRow cards={drafted} />}
  </main>;
}
