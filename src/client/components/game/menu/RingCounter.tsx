import { playAcquisitionSound } from '../../../lib/acquisitionAudio';
import '../../ui/fantasyFrame.css';
import { FantasyOrnament } from '../../ui/FantasyOrnament';
import { JewelryInfo } from '../JewelryInfo';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playShopCoinDrop, playSound } from '../../../lib/gameAudio';
import { apiClient } from '../../../lib/apiClient';
import { useIsAdmin } from '../../../lib/adminRole';
import { useAccountId } from '../../../lib/accountId';
import { ModalDialog } from '../../ui/ModalDialog';
import { Button } from '../../ui/Button';
import { WorldItemArt } from '../WorldItemArt';
import { ShopAppleIcon } from './ShopAppleIcon';
import { GoldCoins } from '../profileParts';
import { ShopBalance } from './ShopChrome';
import type { RingShopResponse, ShopReward } from '../../../../shared/types/api';
import { getItem, itemQuantity, REALM_APPLE, SHOP_APPLE, type ItemBag, type ShopApple } from '../../../../shared/game/items';
import { CardView } from '../CardView';
import { APPLE_QUEST_COUNT, REALM_APPLE_QUEST_COUNT, completeMetatronAppleQuest, isAppleQuestStage, PANDORA_BOX_FLAVOR, type AppleQuestStage, type AppleQuestStatus, type ShopOffer, type ShopOfferId } from '../../../../shared/game/ringShop';
import { MysteryChest, MysteryReveal } from './MysteryReveal';
import { ShopJewelryArt } from './ShopJewelryArt';

import { CardBack } from '../../ui/CardBack';

export function RingCounter({ onSale, onReroll, onBuyingChange, onEntryQuest, onQuestComplete, onQuestTest, onQuestOffered }: { onSale: (purchase?: Pick<ShopOffer, 'slot' | 'rarity'>) => void; onReroll: (item: ShopApple) => void; onBuyingChange: (buying: boolean) => void; onEntryQuest: (status?: AppleQuestStatus) => void; onQuestComplete: (stage: AppleQuestStage) => void; onQuestTest: (stage?: AppleQuestStage) => void; onQuestOffered: (stage: AppleQuestStage) => void }) {
  const account = useAccountId();
  const admin = useIsAdmin();
  const [testStage, setTestStage] = useState<AppleQuestStage>();
  const [appleReward, setAppleReward] = useState<{ id: 'goldenApple' | 'enchantedGoldenApple'; stage: AppleQuestStage; practice: boolean }>();
  const busyRef = useRef(false);
  const questAfterReward = useRef<AppleQuestStage | undefined>(undefined);
  const entered = useRef(false);
  const [quest, setQuest] = useState<AppleQuestStatus>();
  const testing = admin && !!testStage;
  const questStage = testing ? testStage : isAppleQuestStage(quest) ? quest : undefined;
  const questFruit = questStage === 'realm' ? REALM_APPLE : SHOP_APPLE;
  const questCount = questStage === 'realm' ? REALM_APPLE_QUEST_COUNT : APPLE_QUEST_COUNT;
  const questLabel = questStage === 'realm' ? 'Realm Apples' : 'Apples';
  const [turningIn, setTurningIn] = useState(false);
  const [handInOpen, setHandInOpen] = useState(false);
  const [shop, setShop] = useState<RingShopResponse>();
  const [busy, setBusy] = useState<ShopOfferId>();
  const [selected, setSelected] = useState<ShopOfferId | ShopApple>();
  const [apples, setApples] = useState<ItemBag>({});
  const questApples = testing ? questCount : itemQuantity(apples, questFruit);
  const [offeringApple, setOfferingApple] = useState<ShopApple>();
  const [stockMotion, setStockMotion] = useState<'gather' | 'deal'>();
  const [reward, setReward] = useState<ShopReward>();
  const [note, setNote] = useState('');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!account) return;
    let active = true;
    setError(false);
    apiClient.profile().then(result => { if (active) setApples(result.items); }).catch(() => {});
    apiClient.ringShop().then(result => {
      if (!active) return;
      setShop(result);
      if (!entered.current) {
        entered.current = true;
        setQuest(result.appleQuest);
        onEntryQuest(result.appleQuest);
      } else if (result.appleQuest === 'completed' || result.appleQuest === 'first-completed') setQuest(result.appleQuest);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [account, retry, onEntryQuest]);

  useEffect(() => {
    if (!selected) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('[data-shop-inspect]')) setSelected(undefined);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(undefined);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [selected]);

  useEffect(() => {
    const hour = 60 * 60 * 1000;
    const tick = () => { if (!busyRef.current) setRetry(value => value + 1); };
    let timer: number;
    const first = window.setTimeout(() => { tick(); timer = window.setInterval(tick, hour); }, hour - Date.now() % hour + 800);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);

  /** Revalidate the offer, price and wallet on the server before confirming a sale. */
  async function buy(id: ShopOfferId) {
    if (!shop || busyRef.current) return;
    busyRef.current = true;
    onBuyingChange(true);
    setBusy(id);
    setNote('');
    const offer = shop.offers.find(item => item.id === id);
    const expectedFree = offer?.slot === 'box' && offer.price === 0;
    let revealing = false;
    try {
      const result = await apiClient.buyRing({ ringId: id, offerDay: shop.offerDay,
        ...(expectedFree && { expectedFree: true as const }) });
      setShop(result.shop);
      if (result.items) setApples(result.items);
      if (result.status === 'bought' && (result.paidGold ?? offer?.price ?? 0) > 0) playShopCoinDrop();
      const incoming = result.shop.appleQuest;
      const newQuest = result.status === 'bought' && (result.paidGold ?? offer?.price ?? 0) > 0 &&
        isAppleQuestStage(incoming) && incoming !== shop.appleQuest ? incoming : undefined;
      if (newQuest) {
        setQuest(newQuest);
        if (result.reward) questAfterReward.current = newQuest;
        else onQuestOffered(newQuest);
      } else if (result.status === 'bought' && !result.reward) onSale(offer);
      if (result.status === 'bought' && offer && offer.slot !== 'box' && !result.reward) playAcquisitionSound(offer.rarity);
      if (result.reward) { revealing = true; setReward(result.reward); }
      setNote(result.status === 'bought' ? (offer?.slot === 'card' ? 'Added to Album.' : offer?.slot === 'box' ? 'Added to Inventory. Open it from Profile.' : offer?.slot === 'world' ? 'Added to Inventory.' : 'Bought. Equip it in Profile.') :
        result.status === 'owned' ? 'This offer is no longer available.' :
        result.status === 'short' ? 'Not enough Gold.' :
        result.status === 'stale' ? (expectedFree ? 'Free opening no longer available. No Gold was charged.' : 'Stock changed. Check the new offers.') :
        'The shop is busy. Please try again.');
    } catch {
      setNote('Purchase could not be confirmed. Check the shop again before retrying.');
      setRetry(value => value + 1);
    } finally {
      busyRef.current = false;
      if (!revealing) onBuyingChange(false);
      setBusy(undefined);
    }
  }

  /** Give an Apple from the player's Inventory to refresh stock. */
  async function giftApple(item: ShopApple) {
    if (!itemQuantity(apples, item) || busyRef.current) return;
    busyRef.current = true;
    onBuyingChange(true);
    setOfferingApple(item);
    setNote('');
    setSelected(undefined);
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const settle = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));
    let credited = false;
    if (animate) {
      setStockMotion('gather');
      playSound('shuffle', .89, .49);
    }
    try {
      const [result] = await Promise.all([
        apiClient.offerApple(item),
        animate ? settle(420) : Promise.resolve(),
      ]);
      credited = true;
      if (!result.shop) setApples(result.items);
      const updated = result.shop ?? await apiClient.ringShop();
      setShop(updated);
      if (animate) {
        setStockMotion('deal');
        playSound('reward', item === REALM_APPLE ? 1.09 : .91, .42);
        await settle(490);
      }
      onReroll(item);
      setNote(item === REALM_APPLE ? 'Realm Apple given. Legendary stock refreshed.' : 'Apple given. Stock refreshed.');
    } catch {
      setRetry(value => value + 1);
      setNote(credited ? 'Apple given. Checking the new stock.' : 'The apple could not be offered. Check your Inventory.');
    } finally {
      setStockMotion(undefined);
      busyRef.current = false;
      onBuyingChange(false);
      setOfferingApple(undefined);
    }
  }

  function startQuestTest(stage: AppleQuestStage) {
    if (!admin || busyRef.current) return;
    setHandInOpen(false);
    setTestStage(stage);
    setNote('');
    onQuestTest(stage);
  }

  function stopQuestTest() {
    setTestStage(undefined);
    setHandInOpen(false);
    onQuestTest();
  }

  /** Confirm the hand-in explicitly; ordinary Apple gifts still refresh stock. */
  async function turnInApples() {
    if (!questStage || busyRef.current || questApples < questCount) return;
    busyRef.current = true;
    setHandInOpen(false);
    setTurningIn(true);
    onBuyingChange(true);
    setNote('');
    let revealing = false;
    try {
      if (testing) {
        const sample = completeMetatronAppleQuest({ items: {}, boxes: {}, appleQuest: questStage }, { [questFruit]: questCount }, questStage);
        if (!sample) throw new Error('Invalid Apple quest preview');
        setTestStage(undefined);
        setAppleReward({ id: sample.cardId, stage: questStage, practice: true });
      } else {
        const result = await apiClient.completeAppleQuest(questStage);
        setApples(result.items);
        setQuest(questStage === 'realm' ? 'completed' : 'first-completed');
        setAppleReward({ id: result.cardId, stage: questStage, practice: false });
      }
      revealing = true;
      if (!testing) playAcquisitionSound('Legendary');
    } catch {
      setNote('Could not hand in the Apples. Check your Inventory.');
      setRetry(value => value + 1);
    } finally {
      busyRef.current = false;
      setTurningIn(false);
      if (!revealing) onBuyingChange(false);
    }
  }

  function continueFromAppleReward() {
    if (!appleReward) return;
    setAppleReward(undefined);
    onQuestComplete(appleReward.stage);
    onBuyingChange(false);
  }

  if (!account) return <p className="ring-counter-state">Sign in to buy jewelry with Gold.</p>;
  if (error) return <div className="ring-counter-state">Could not load the shop. <button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button></div>;
  if (!shop) return <p className="ring-counter-state" role="status">Loading stock.</p>;
  return <section className="ring-counter" aria-label="Metatron's stock">
    <ShopBalance gold={shop.gold} />
    {appleReward && <ModalDialog title="Quest Reward"
      onDismiss={() => undefined}
      actions={<Button variant="menuPrimary" className="col-span-2 justify-self-center" autoFocus onClick={continueFromAppleReward}>Continue</Button>}>
      <div className="shop-apple-quest-reward"><div inert><CardView cardId={appleReward.id}/></div>
        <p>{appleReward.practice ? 'Test only. Nothing was spent or added.' : 'Added to your Album.'}</p>
      </div>
    </ModalDialog>}
    {handInOpen && <ModalDialog title="An Offering" onDismiss={() => setHandInOpen(false)}
      actions={<><Button variant="menu" autoFocus onClick={() => setHandInOpen(false)}>Keep them</Button>
        <Button variant="menuPrimary" onClick={() => void turnInApples()}>Offer Apples</Button></>}>
      <p>Give Metatron {questCount} {questLabel}?</p>
    </ModalDialog>}
    {admin && <div className="shop-apple-admin" aria-label="Admin quest tests">
      <Button variant="menu" disabled={!!busy || turningIn || !!reward} onClick={() => startQuestTest('offered')}>Test Apple Quest</Button>
      <Button variant="menu" disabled={!!busy || turningIn || !!reward} onClick={() => startQuestTest('realm')}>Test Realm Quest</Button>
      {testing && <Button variant="menu" onClick={stopQuestTest}>Exit Test</Button>}
    </div>}
    <div className="shop-apple-offer">
      {questStage && <div className="shop-apple-quest">
        <span>{testing && 'Test: '}{Math.min(questApples, questCount)}/{questCount} {questLabel} for Metatron</span>
        {questApples >= questCount && <button type="button" className="ring-counter-price"
          disabled={turningIn || busy !== undefined || offeringApple !== undefined} onClick={() => setHandInOpen(true)}>
          {turningIn ? 'Giving…' : 'Hand in ' + questLabel}
        </button>}
      </div>}
      {([SHOP_APPLE, REALM_APPLE] as const).map(item => {
        const count = itemQuantity(apples, item);
        const name = item === SHOP_APPLE ? 'Apple' : getItem(item).name;
        const inspected = selected === item;
        const description = getItem(item).description;
        return count > 0 && <div key={item} className="shop-apple-row" data-shop-inspect>
          <button type="button" className="shop-apple-icon-button" aria-label={name + ': ' + count + ' available'}
            title={name} aria-expanded={inspected} onClick={() => { setNote(''); setSelected(inspected ? undefined : item); }}>
            <ShopAppleIcon item={item} /><span aria-hidden="true">×{count}</span>
          </button>
          {inspected && <div className="shop-apple-popover fantasy-float">
            <FantasyOrnament />
            <strong>{name}</strong>
            <p className="whitespace-pre-line">{description}</p>
            <button type="button" className="ring-counter-price" disabled={busy !== undefined || offeringApple !== undefined}
              onClick={() => void giftApple(item)}>{offeringApple === item ? 'Giving…' : 'Give ' + name}</button>
          </div>}
        </div>;
      })}
    </div>
    <div className="ring-counter-layer">
      <div className="ring-counter-frame">
        <div className="ring-counter-shelf">
          <ul className="ring-counter-stock" data-stock-motion={stockMotion} aria-busy={stockMotion !== undefined}>
            {shop.offers.map((offer, slot) => {
              const box = offer.slot === 'box';
              const owned = offer.slot === 'box' ? shop.opened.includes(offer.id) : offer.slot === 'card' ? shop.imbueBought : offer.slot === 'world' ? shop.tomeBought : shop.soldOut.includes(offer.id);
              const inspecting = selected === offer.id;
              const detailsId = 'shop-details-' + offer.id;
              const short = shop.gold < offer.price;
              const free = box && !owned && offer.price === 0;
              const priceLabel = owned ? offer.name + (box ? ' bought' : ' owned') : free ? 'Claim ' + offer.name + ' for free' :
                'Buy ' + offer.name + ' for ' + offer.price + ' Gold' + (short ? ', not enough Gold' : '');
              return <li key={offer.id} className="ring-counter-item" style={{ '--shop-slot': slot } as CSSProperties} data-rarity={offer.rarity} data-box={box || undefined}>
                <span className="ring-counter-name" title={offer.name}>{offer.name}</span>
                <button type="button" className="ring-counter-disc" data-card={offer.slot === 'card' || undefined} aria-expanded={inspecting} aria-controls={inspecting ? detailsId : undefined} data-shop-inspect
                  aria-label={'Inspect ' + offer.name} onClick={() => { setNote(''); setSelected(previous => previous === offer.id ? undefined : offer.id); }}>
                  {free && <span className="pandora-free-ribbon" aria-hidden="true">Free</span>}
                  {offer.slot === 'box' ? <MysteryChest /> : offer.slot === 'card' ? <CardBack className="shop-card-back" /> : offer.slot === 'world' ? <WorldItemArt item={getItem(offer.id)} className="shop-item-art" /> : <ShopJewelryArt offer={offer} />}
                </button>
                {inspecting && offer.slot === 'card' && <div className="shop-full-card fantasy-float" id={detailsId} data-shop-inspect>
                  <FantasyOrnament />
                  <CardView cardId={offer.cardId} label={'Close ' + offer.name + ' card preview'} onClick={() => setSelected(undefined)} />
                </div>}
                {inspecting && offer.slot !== 'card' && <div className="ring-counter-popover fantasy-float" id={detailsId} data-shop-inspect data-jewelry={(!box && offer.slot !== 'world') || undefined}>
                  {offer.slot === 'box' ? <>
                    <FantasyOrnament />
                    <strong>{offer.name}</strong>
                    <p>{PANDORA_BOX_FLAVOR}</p>
                    <span>{free ? 'Your daily box costs no Gold. It goes to your Inventory; open it from Profile when you dare.' : 'It goes to your Inventory. Open it from Profile. Anything can happen.'}</span>
                  </> : offer.slot === 'world' ? <>
                    <FantasyOrnament /><strong>{offer.name}</strong><small>Rare world item</small><p className="whitespace-pre-line">{getItem(offer.id).description}</p>
                  </> : <JewelryInfo id={offer.id} name={offer.name} slot={offer.slot} givenRarity={offer.rarity} flavor={offer.flavor} effect={offer.effect} />}
                </div>}
                <button type="button" className="ring-counter-price" disabled={owned || short || busy !== undefined || offeringApple !== undefined}
                  aria-label={priceLabel}
                  onClick={() => void buy(offer.id)}>
                  {owned ? box ? 'Bought' : 'Owned' : busy === offer.id ? 'Buying' : free ? 'Claim free' : <><GoldCoins /> {offer.price}</>}
                </button>
              </li>;
            })}
          </ul>
          <div className="ring-counter-readout">
            {note && <p role="status">{note}</p>}
          </div>
        </div>
      </div>
    </div>
    {reward && <MysteryReveal reward={reward} onClose={() => { setReward(undefined);
      const pendingQuest = questAfterReward.current;
      questAfterReward.current = undefined;
      if (pendingQuest) onQuestOffered(pendingQuest);
      else onSale();
      onBuyingChange(false); }} />}
  </section>;
}
