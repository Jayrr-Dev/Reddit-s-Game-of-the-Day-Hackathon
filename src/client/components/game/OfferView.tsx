// ===================================================================
// OFFER VIEW
// Pick one of the offered cards after a won fight or at the dark altar.
// ===================================================================

import { getItem, type ItemId } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import './spoilsOffer.css';
import './combat/godlyBlessing.css';
import { godlyBlessingTitle, type GodlyBlessingTier } from '../../../shared/game/godlyBlessing';
import { godlyFightReward } from '../../../shared/game/cityGodlyBlessing';
import type { CardId } from '../../../shared/game/cards';
import { equipmentItem } from '../../../shared/game/equipmentCatalog';
import { playSound } from '../../lib/gameAudio';
import { isLegendary, playItemObtained, playLegendaryFind } from '../../lib/acquisitionAudio';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RunAction } from '../../../shared/game/run';
import { GoldAmount } from './GoldAmount';
import { Button } from '../ui/Button';
import { CardView } from './CardView';
import { BossDropNotice, JewelryInfo } from './JewelryInfo';
import { ItemInfoPopover } from '../ui/ItemInfoPopover';
import { ShopJewelryArt } from './menu/ShopJewelryArt';
import { ringInventory, type ShopRingId } from '../../../shared/game/ringShop';
import { RingUnlockNotice } from './RingUnlockNotice';

/** A piece of jewelry won in battle; it joins the collection when the run is saved.
 *  Clicking the panel opens the same stats popover the Character sheet uses. */
function FoundJewelry({ id }: { id: ShopRingId }) {
  const [piece] = ringInventory([id]);
  const [anchor, setAnchor] = useState<HTMLElement>();
  const dismissStats = useCallback(() => setAnchor(undefined), []);
  if (!piece) return null;
  return <aside className="spoils-world-item" aria-label="Equipment found" data-inspectable>
    <h3>Equipment Found</h3>
    <div className="spoils-item-art"><ShopJewelryArt offer={piece} /></div>
    <strong>{piece.name}</strong>
    <p>Added to your jewelry collection.</p>
    {/* Stretched over the whole panel so the layout stays unchanged. */}
    <button type="button" className="spoils-item-inspect" aria-haspopup="dialog" aria-expanded={Boolean(anchor)}
      aria-label={`See ${piece.name} stats`} title={`See ${piece.name} stats`}
      onClick={event => setAnchor(event.currentTarget)} />
    {anchor && <ItemInfoPopover title={'About ' + piece.name} anchor={anchor} onDismiss={dismissStats}>
      <JewelryInfo id={piece.id} name={piece.name} slot={piece.slot} />
    </ItemInfoPopover>}
  </aside>;
}

export type OfferViewProps = {
  title: string;
  rerolls?: number;
  /** A boss pick is a fixed rarity draw, so it shows no Reroll button. */
  fixedOffers?: boolean;
  subtitle: string;
  offers: CardId[];
  goldReward?: number | undefined;
  xpReward?: number | undefined;
  unlockedRingSlot?: number | undefined;
  bossLoot?: string | undefined;
  /** What this victory dropped: a bag item or a piece of jewelry. */
  foundDrop?: { item?: ItemId; jewelry?: ShopRingId } | undefined;
  questReward?: CardId | undefined;
  /** Tier of the blessed unit beaten in this fight. */
  godlyBlessing?: GodlyBlessingTier | undefined;
  /** Blessing III's Legendary equipment. */
  godlyLoot?: string | undefined;
  onAction: (action: RunAction) => void;
};

function FoundWorldItem({ id }: { id: ItemId }) {
  const item = getItem(id);
  // Found panels keep it to one short line; the Inventory tab has the full rules.
  const copy = item.summary;
  return <aside className="spoils-world-item" aria-label="Items found">
    <h3>Items Found</h3>
    <div className="spoils-item-art"><WorldItemArt item={item} className="spoils-item-image" /></div>
    <strong>{item.name}</strong>
    <p>{copy}</p>
  </aside>;
}

/** Plays the prize sting once when the spoils screen opens with a found item or jewelry. */
const usePrizeSound = (foundDrop: OfferViewProps['foundDrop']) => {
  const hasPrize = !!(foundDrop?.item || foundDrop?.jewelry);
  const legendary = isLegendary(equipmentItem(foundDrop?.jewelry)?.rarity);
  // A ref, so a remount in dev (Strict Mode) or a reroll never plays it twice.
  const played = useRef(false);
  useEffect(() => {
    if (!hasPrize || played.current) return;
    played.current = true;
    if (legendary) playLegendaryFind();
    else playItemObtained();
  }, [hasPrize, legendary]);
};

// --- GODLY BLESSING SPOILS ---
/** Gold banner: which blessing fell, the Gold/XP multiplier, and Blessing III's Legendary gear. */
const GodlySpoils = ({ tier, loot }: { tier: GodlyBlessingTier | undefined; loot: string | undefined }) => {
  if (!tier) return null;
  const reward = godlyFightReward(tier);
  const item = equipmentItem(loot);
  return <aside className="godly-spoils" aria-label="Godly Blessing spoils">
    <strong className="godly-flavor font-display">{godlyBlessingTitle(tier)} overcome</strong>
    <p className="text-sm">Heaven's favour spills over: x{reward.goldMultiplier} Gold and x{reward.xpMultiplier} XP.</p>
    {item && <JewelryInfo id={item.id} name={item.name} slot={item.slot} found />}
  </aside>;
};

// --- SPOILS STEPS ---
type SpoilsHeadingProps = { title: string; subtitle: string };

/** The big title and one-line prompt shared by both spoils steps. */
const SpoilsHeading = ({ title, subtitle }: SpoilsHeadingProps) => (
  <header className="offer-heading text-center">
    <h2 className="font-display text-xl font-bold">{title}</h2>
    <p className="text-sm text-ink-muted" aria-live="polite">{subtitle}</p>
  </header>
);

type RewardTotalsProps = Pick<OfferViewProps, 'goldReward' | 'xpReward'>;

/** Gold and XP earned, in one centred row. */
const RewardTotals = ({ goldReward, xpReward }: RewardTotalsProps) => {
  if (goldReward === undefined && xpReward === undefined) return null;
  return <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-accent font-display font-bold">
    {goldReward !== undefined && <GoldAmount amount={goldReward} gained />}
    {xpReward !== undefined && <span>+{xpReward} XP</span>}
  </div>;
};

/**
 * True when the victory gave something besides gold and XP. Only then does the
 * spoils screen open on its own loot step; plain gold rides on the card pick
 * so ordinary fights stay one click shorter.
 */
const hasLootStep = (props: OfferViewProps) => !!(
  props.foundDrop?.item || props.foundDrop?.jewelry || props.bossLoot
  || props.questReward || props.unlockedRingSlot !== undefined || props.godlyBlessing
);

type LootStepProps = OfferViewProps & { onNext: () => void };

/** Step 1: everything the fight dropped (gold, XP, items, jewelry), then Next. */
const LootStep = ({ title, questReward, bossLoot, goldReward, xpReward, unlockedRingSlot, foundDrop, godlyBlessing, godlyLoot, onNext }: LootStepProps) => (
  <div className="spoils-offer flex flex-col items-center gap-4">
    <SpoilsHeading title={title} subtitle="Loot from the battle." />
    <RewardTotals goldReward={goldReward} xpReward={xpReward} />
    {questReward && <figure className="flex flex-col items-center gap-2">
      <CardView cardId={questReward} isPreview />
      <figcaption>Added to your deck</figcaption>
    </figure>}
    <GodlySpoils tier={godlyBlessing} loot={godlyLoot} />
    <BossDropNotice id={bossLoot} />
    {unlockedRingSlot !== undefined && <RingUnlockNotice slots={[unlockedRingSlot]} />}
    <div className="spoils-content">
      {foundDrop?.item && <FoundWorldItem id={foundDrop.item} />}
      {foundDrop?.jewelry && <FoundJewelry id={foundDrop.jewelry} />}
    </div>
    <div className="offer-actions flex items-center justify-center gap-2">
      <Button variant="menu" onClick={onNext}>Next</Button>
    </div>
  </div>
);

type CardPickStepProps = OfferViewProps & { showTotals: boolean };

/** Step 2 (or the only step): pick one card, reroll or skip. */
const CardPickStep = ({ title, rerolls, fixedOffers, subtitle, offers, goldReward, xpReward, showTotals, onAction }: CardPickStepProps) => {
  const [selected, setSelected] = useState<number | null>(null);
  const isSpoils = rerolls !== undefined;
  return (
  <div className={`${isSpoils ? 'spoils-offer' : 'run-panel'} flex flex-col items-center gap-4`}>
    <SpoilsHeading title={title} subtitle={selected === null ? subtitle : 'Take the highlighted card, or select it again.'} />
    {showTotals && <RewardTotals goldReward={goldReward} xpReward={xpReward} />}
    <div className={isSpoils ? 'spoils-cards' : 'flex flex-wrap justify-center gap-3'}>
      {offers.map((cardId, offerIndex) => (
        <CardView
          key={`${cardId}-${offerIndex}`}
          cardId={cardId}
          selected={selected === offerIndex}
          onClick={() => { if (selected === offerIndex) { onAction({ type: 'pickCard', offerIndex }); } else setSelected(offerIndex); }}
        />
      ))}
    </div>
    <div className="offer-actions flex flex-wrap items-center justify-center gap-2">
    {/* TAKE CARD: an explicit confirm, so a second click on a keyword can open its tooltip without claiming the card. */}
    {selected !== null && <Button variant="menuPrimary" className="whitespace-nowrap"
      onClick={() => onAction({ type: 'pickCard', offerIndex: selected })}>Take card</Button>}
    {isSpoils && !fixedOffers && <Button variant="menu" className="whitespace-nowrap" disabled={!rerolls}
      onClick={() => { playSound('shuffle'); setSelected(null); onAction({ type: 'rerollReward' }); }}>Reroll ({rerolls})</Button>}
    <Button
      variant="menu" className="max-w-40"
      onClick={() => onAction({ type: 'pickCard', offerIndex: null })}
    >
      Skip
    </Button>
    </div>
  </div>
  );
};

// --- COMPONENT ---
/**
 * Spoils in two steps: what the fight dropped first (with a Next button),
 * then the card pick. A fight that only paid gold and XP skips straight
 * to the cards and shows the totals there.
 */
export const OfferView = (props: OfferViewProps) => {
  const showsLoot = hasLootStep(props);
  const [lootSeen, setLootSeen] = useState(false);
  usePrizeSound(props.foundDrop);
  if (showsLoot && !lootSeen) return <LootStep {...props} onNext={() => setLootSeen(true)} />;
  return <CardPickStep {...props} showTotals={!showsLoot} />;
};
