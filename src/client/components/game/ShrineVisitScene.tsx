import { useState } from 'react';
import {
  SHRINE_BLESSED_FIGHTS, SHRINE_DAMAGE_BONUS, SHRINE_EXPLORE_FLAVOR, SHRINE_OFFERING_BLESSINGS, SHRINE_OFFERING_FIGHTS, SHRINE_OFFERING_TIERS,
  type ShrineOfferingBlessing, type ShrineOfferingBlessingId, type ShrineOfferingTierId,
} from '../../../shared/game/shrineBlessing';
import chapelArt from '../../assets/terrain/cathedral-nave.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';

// --- TYPES ---
/** What the receipt screen shows after a blessing lands. */
export type ShrineReceipt = { word: 'Damage' | 'Healing' | 'Guard'; percent: number; fights: number };

type ShrineVisitProps = {
  onChoose: (choice: 'explore' | 'bless') => void;
  /** Undefined hides the paid blessings (runs older than the timed-modifier ledger). */
  onOffer?: ((blessing: ShrineOfferingBlessingId, tier: ShrineOfferingTierId) => void) | undefined;
  gold: number;
  receipt?: ShrineReceipt | undefined;
  onContinue?: (() => void) | undefined;
};

// --- CONSTANTS ---
const READOUT_CLASS = { Damage: 'encounter-readout-damage', Healing: 'encounter-readout-heal', Guard: 'encounter-readout-guard' } as const;
const CHAPEL = <EncounterImage src={chapelArt} />;

// --- HELPERS ---
/** Rules line for one paid tier of a blessing, e.g. "+50% Guard for the next 3 battles." */
const offeringDetail = (blessing: ShrineOfferingBlessing, percent: number) => blessing.kind === 'Randomly'
  ? '+' + percent + '% Damage, Healing or Guard, Randomly, for the next ' + SHRINE_OFFERING_FIGHTS + ' battles.'
  : '+' + percent + '% ' + blessing.kind + ' for the next ' + SHRINE_OFFERING_FIGHTS + ' battles.';

// --- SHRINE VISIT SCENE ---
/** The shrine's choice screen: explore, the free blessing, or a paid blessing in three gold tiers. */
export function ShrineVisitScene({ onChoose, onOffer, gold, receipt, onContinue }: ShrineVisitProps) {
  const [view, setView] = useState<'main' | 'blessings' | ShrineOfferingBlessing>('main');
  if (onContinue && receipt) return <ShrineReceiptScene receipt={receipt} onContinue={onContinue} />;
  if (view === 'blessings') return <ShrineBlessingList onPick={setView} onBack={() => setView('main')} />;
  if (typeof view === 'object' && onOffer) return <ShrineTierList blessing={view} gold={gold}
    onBuy={tier => onOffer(view.id, tier)} onBack={() => setView('blessings')} />;
  return <EncounterScene title="The Shrine" art={CHAPEL}
    description={<p>One lamp still burns. Behind it, the passage disappears into shadow.</p>}>
    <EncounterChoice label="Explore" detail={SHRINE_EXPLORE_FLAVOR} onClick={() => onChoose('explore')} />
    <EncounterChoice label="Take the blessing" detail={'+' + SHRINE_DAMAGE_BONUS + '% damage for the next ' + SHRINE_BLESSED_FIGHTS + ' fights.'}
      onClick={() => onChoose('bless')} />
    {onOffer && <EncounterChoice label="Leave a tithe" detail="Pay Gold for a stronger blessing." onClick={() => setView('blessings')} />}
  </EncounterScene>;
}

// --- RECEIPT ---
/** Shown once after any blessing, free or paid. */
function ShrineReceiptScene({ receipt, onContinue }: { receipt: ShrineReceipt; onContinue: () => void }) {
  return <EncounterScene title="The Shrine" art={CHAPEL}
    narration="The flame leans toward you. Its heat follows your hand."
    result={<span className={READOUT_CLASS[receipt.word]}>+{receipt.percent}% {receipt.word} for {receipt.fights} fights</span>}>
    <EncounterChoice label="Continue" detail="Leave the candles burning." onClick={onContinue} autoFocus />
  </EncounterScene>;
}

// --- BLESSING LIST ---
/** The four paid blessings, by their shrine names. */
function ShrineBlessingList({ onPick, onBack }: { onPick: (blessing: ShrineOfferingBlessing) => void; onBack: () => void }) {
  return <EncounterScene title="The Shrine" kicker="Tithe" art={CHAPEL}
    description={<p>Coins on the altar. The lamp waits to hear what you ask for.</p>}>
    {SHRINE_OFFERING_BLESSINGS.map(blessing => <EncounterChoice key={blessing.id} label={blessing.name}
      detail={blessing.kind === 'Randomly' ? 'Damage, Healing or Guard, Randomly.' : 'More ' + blessing.kind + '.'}
      onClick={() => onPick(blessing)} />)}
    <EncounterChoice label="Back" detail="Keep your coins for now." onClick={onBack} />
  </EncounterScene>;
}

// --- TIER LIST ---
/** Three price tiers for one blessing, cheapest first; unaffordable tiers are disabled. */
function ShrineTierList({ blessing, gold, onBuy, onBack }: { blessing: ShrineOfferingBlessing; gold: number; onBuy: (tier: ShrineOfferingTierId) => void; onBack: () => void }) {
  return <EncounterScene title={blessing.name} kicker="The Shrine" art={CHAPEL}
    description={<p>The bigger the gift, the brighter the flame.</p>}>
    {SHRINE_OFFERING_TIERS.map(tier => <EncounterChoice key={tier.id} label={tier.name} detail={offeringDetail(blessing, tier.percent)}
      goldCost={tier.gold} disabled={gold < tier.gold} onClick={() => onBuy(tier.id)} />)}
    <EncounterChoice label="Back" detail="Choose another blessing." onClick={onBack} />
  </EncounterScene>;
}
