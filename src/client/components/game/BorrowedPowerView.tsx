import { useEffect, useState } from 'react';
import { playSound } from '../../lib/gameAudio';
import { borrowedBenefit, borrowedPrice, type BorrowedPower } from '../../../shared/game/borrowedPowers';
import { Button } from '../ui/Button';
import { ModalDialog } from '../ui/ModalDialog';
import { BorrowedPowerArt, BorrowedPowerMark, powerPlate } from './BorrowedPowerArt';
import { BorrowedPowerTargets, type PowerDeck } from './BorrowedPowerTargets';
import { powerTargetCount } from '../../../shared/game/borrowedDeckEdits';
import './borrowedPower.css';
import { LegendaryText } from '../ui/LegendaryText';

/** Matches the borrowed-power-take animation in borrowedPower.css. */
const TAKE_BURST_MS = 650;

/** Show the full benefit and price before the player commits a choice. */
export function BorrowedPowerChoices({ powers, caption, onPick, onBack, reroll, deck }: {
  powers: readonly BorrowedPower[]; caption: string; onPick: (index: number, targets?: number[]) => void; onBack?: () => void;
  /** Daily Run draft only: rerolls spend the draft's shared refresh tokens. */
  reroll?: { left: number; onReroll: () => void };
  /** Cards Destroy and Transform can pick from. */
  deck: PowerDeck;
}) {
  const [selected, setSelected] = useState<number>();
  const [picking, setPicking] = useState<BorrowedPower>();
  // REVEAL CUE: the offer lands with the artifact reveal sound, once per screen.
  useEffect(() => { playSound('artifactReveal', 1, .8); }, []);
  const [taking, setTaking] = useState<number>();
  // TAKE POWER: sound and absorb burst first, then hand the pick on once the burst ends.
  const take = (targets?: number[]) => {
    if (selected === undefined || taking !== undefined) return;
    const power = powers[selected];
    // Deck powers open the card picker first; the burst plays once the picks are in.
    if (power && !targets && powerTargetCount(power) > 0) { setPicking(power); return; }
    setPicking(undefined);
    setTaking(selected);
    playSound('buffMajor', 1, .9);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => onPick(selected, targets), reduced ? 0 : TAKE_BURST_MS);
  };
  if (picking) return <BorrowedPowerTargets power={picking} deck={deck}
    onConfirm={targets => take(targets)} onBack={() => setPicking(undefined)}/>;
  return <main className="run-results results-layout borrowed-power-view" aria-label="Choose a Borrowed Power">
    <header><h1>Borrowed Power</h1><p className="mt-2 text-sm text-ink-muted">{caption}</p></header>
    <div className="borrowed-power-cards" aria-label="Available powers">
      {powers.map((power, index) => {
        const plate = powerPlate(power);
        const price = borrowedPrice(power);
        return <button className="borrowed-power-card" key={index} type="button"
          aria-pressed={selected === index} data-power-rarity={power.rarity} data-frame={plate.frame}
          data-taking={taking === index || undefined} disabled={taking !== undefined && taking !== index}
          onClick={() => { if (taking === undefined) setSelected(index); }}>
          <span className="borrowed-power-card-top"><LegendaryText text={power.rarity} /></span>
          <BorrowedPowerArt plate={plate}/>
          <span className="borrowed-power-copy">
            <span>{plate.name}</span>
            <strong>{borrowedBenefit(power)}</strong>
            {price && <small>{price}</small>}
          </span>
        </button>;
      })}
    </div>
    <div className={'results-actions' + (onBack || reroll ? '' : ' draft-primary')}>
      <Button variant="menuPrimary" disabled={selected === undefined || taking !== undefined}
        onClick={() => take()}>Take power</Button>
      {reroll && <Button variant="menu" disabled={reroll.left === 0 || taking !== undefined}
        onClick={() => { playSound('shuffle'); reroll.onReroll(); }}>Reroll ({reroll.left})</Button>}
      {onBack && <Button variant="menu" onClick={onBack}>Back</Button>}
    </div>
  </main>;
}

/** A permanent run buff with an inspectable ledger of all selected powers. */
export function BorrowedPowerBuff({ powers }: { powers: readonly BorrowedPower[] }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="borrowed-power-buff" type="button" aria-label={'Borrowed Power, ' + powers.length + ' active'}
      title="Borrowed Power" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <BorrowedPowerMark className="borrowed-power-mark" />
      <span>{powers.length}</span>
    </button>
    {open && <BorrowedPowerLedger powers={powers} onClose={() => setOpen(false)} />}
  </>;
}

/** Owned powers as a grid of square art tiles; tapping one shows its name, tier, effect and debt below. */
function BorrowedPowerLedger({ powers, onClose }: { powers: readonly BorrowedPower[]; onClose: () => void }) {
  const [inspected, setInspected] = useState(0);
  const power = powers[inspected];
  return <ModalDialog title="Borrowed Power" onDismiss={onClose}
    actions={<Button className="col-span-2" variant="menu" onClick={onClose}>Done</Button>}>
    <div className="borrowed-ledger-grid" role="group" aria-label="Owned powers">
      {powers.map((owned, index) => {
        const plate = powerPlate(owned);
        return <button key={index} type="button" className="borrowed-ledger-tile" data-power-rarity={owned.rarity}
          data-frame={plate.frame} aria-pressed={index === inspected} aria-label={plate.name + ': ' + borrowedBenefit(owned)}
          onClick={() => setInspected(index)}>
          <BorrowedPowerArt plate={plate} square />
        </button>;
      })}
    </div>
    {power && <BorrowedPowerDetail power={power} />}
  </ModalDialog>;
}

/** The inspected power: its family name, tier, what it gives and what it costs. */
function BorrowedPowerDetail({ power }: { power: BorrowedPower }) {
  const plate = powerPlate(power);
  const price = borrowedPrice(power);
  return <div className="borrowed-ledger-detail" data-power-rarity={power.rarity} aria-live="polite">
    <span className="borrowed-ledger-name" style={{ color: plate.color }}>{plate.name}</span>
    <span className="borrowed-ledger-tier"><LegendaryText text={power.rarity} /></span>
    <strong>{borrowedBenefit(power)}</strong>
    {price && <small>Debt: {price}</small>}
  </div>;
}
