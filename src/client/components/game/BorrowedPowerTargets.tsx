import { useState } from 'react';
import { powerTargetCount } from '../../../shared/game/borrowedDeckEdits';
import { borrowedBenefit, type BorrowedPower } from '../../../shared/game/borrowedPowers';
import { getCard, type CardId } from '../../../shared/game/cards';
import type { Imbue } from '../../../shared/game/types';
import { Button } from '../ui/Button';
import { CardView } from './CardView';

// --- TYPES ---
/** The deck the picker shows: card per copy position, which copies can be picked, and their imbues. */
export type PowerDeck = { cards: readonly CardId[]; live: readonly number[]; imbues?: Readonly<Partial<Record<number, readonly Imbue[]>>> };
type Props = { power: BorrowedPower; deck: PowerDeck; onConfirm: (targets: number[]) => void; onBack: () => void };

// --- HELPERS ---
/** Verb on the confirm button, so the player knows what happens to the picked cards. */
const confirmVerb = (power: BorrowedPower) =>
  power.benefit.kind === 'destroy' ? 'Destroy' : power.benefit.kind === 'transform' ? 'Transform' : 'Add card';

// --- PICKER ---
/** Second step of a deck power: toggle exactly the needed picks, then confirm them together. */
export function BorrowedPowerTargets({ power, deck, onConfirm, onBack }: Props) {
  const [chosen, setChosen] = useState<readonly number[]>([]);
  const need = powerTargetCount(power);
  const toggle = (target: number) => setChosen(current => current.includes(target)
    ? current.filter(entry => entry !== target) : need === 1 ? [target] : current.length < need ? [...current, target] : current);
  // Add card picks one of its offered cards; Destroy and Transform pick live copies of the deck.
  const options = power.benefit.kind === 'addCard'
    ? power.benefit.cards.map((cardId, target) => ({ target, cardId, imbues: [] as readonly Imbue[] }))
    : deck.live.map(target => ({ target, cardId: deck.cards[target]!, imbues: deck.imbues?.[target] ?? [] }));
  return <main className="run-results results-layout borrowed-power-view" aria-label="Choose cards for this power">
    <header><h1>{borrowedBenefit(power)}</h1>
      <p className="mt-2 text-sm text-ink-muted">Pick {need === 1 ? '1 card' : need + ' cards'} ({chosen.length}/{need}).</p></header>
    <div className="borrowed-power-targets" role="group" aria-label="Cards">
      {options.map(({ target, cardId, imbues }) => <CardView key={target} cardId={cardId} size="offer" imbues={imbues}
        selected={chosen.includes(target)}
        label={(chosen.includes(target) ? 'Unselect ' : 'Select ') + getCard(cardId).name}
        onClick={() => toggle(target)}/>)}
    </div>
    <div className="results-actions">
      <Button variant="menuPrimary" disabled={chosen.length !== need} onClick={() => onConfirm([...chosen])}>
        {confirmVerb(power)}</Button>
      <Button variant="menu" onClick={onBack}>Back</Button>
    </div>
  </main>;
}
