import { playAcquisitionSound } from '../../../lib/acquisitionAudio';
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { borrowedBenefit, borrowedPrice, type BorrowedPower, type PowerRarity } from '../../../../shared/game/borrowedPowers';
import { dailyPandoraArtifact, storyPandoraArtifact } from '../../../../shared/game/pandoraArtifacts';
import { PandoraArtifactArt } from '../PandoraArtifact';
import { worldCurseFor } from '../../../../shared/game/worldCurses';
import { InkCurseSeal } from './InkCurseSeal';
import { WorldCurseEffects, WorldSeal } from './WorldCurseShowcase';
import { pandoraRunCopy, pandoraGoldBreakdown } from '../../../../shared/game/pandora';
import { GoldCoins } from '../profileParts';
import { getItem } from '../../../../shared/game/items';
import { WorldItemArt } from '../WorldItemArt';
import { getCard } from '../../../../shared/game/cards';
import { CardView } from '../CardView';
import { PANDORA_BOX_NAME, shopCardRarity } from '../../../../shared/game/ringShop';
import type { ShopReward } from '../../../../shared/types/api';
import { playSound } from '../../../lib/gameAudio';
import { MagicCircle } from '../fx/MagicCircle';
import { ShopJewelryArt } from './ShopJewelryArt';
import { JewelryInfo } from '../JewelryInfo';
import './ring-counter.css';
import { LegendaryText } from '../../ui/LegendaryText';
import { MysteryChest } from './MysteryChest';
export { MysteryChest };

const CURSE_REVEAL_MARKS = {
  blood: { stamp: 'M12 2c-3 5-7 9-7 14a7 7 0 0 0 14 0c0-5-4-9-7-14zm-4 14 4 2 4-2', hue: 354, variation: 2 },
  healing: { stamp: 'M4 6c4-4 7-2 8 0 2-2 6-3 8 0 4 4-4 11-8 15-4-4-12-11-8-15zm5 3 6 6m0-6-6 6', hue: 286, variation: 4 },
  guard: { stamp: 'M12 3l9 4v6c0 4-4 7-9 9-5-2-9-5-9-9V7zm1 3-4 7h5l-2 7', hue: 197, variation: 5 },
  fever: { stamp: 'M12 2l7 7-7 13-7-13zM5 9h14m-8 1 4 5-5 2', hue: 27, variation: 1 },
  shackles: { stamp: 'M8 6l3-3 5 5-3 3m3 2 3 3-5 5-3-3m-3-5 8-8m-3 9-8 8', hue: 48, variation: 3 },
  opening: { stamp: 'm13 2-8 12h6l-1 8 9-12h-6zM3 6h5m8 13h5', hue: 131, variation: 6 },
} as const;

const REVEAL_MS = { Common: 3600, Uncommon: 4000, Rare: 4600, Epic: 5250, Legendary: 6200 };
const LOOT_COUNT = { Common: 14, Uncommon: 22, Rare: 32, Epic: 44, Legendary: 56 };
type ChestRarity = keyof typeof REVEAL_MS;
type RevealReward = ShopReward | { kind: 'dailyPower'; power: BorrowedPower };
const POWER_REVEAL_RARITY: Record<PowerRarity, ChestRarity> = {
  common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary',
};
const RIBBONS = [
  'M380 356 C333 325 260 298 261 252 C263 197 504 257 501 171 C492 102 260 174 263 98 C271 38 493 54 570 20',
  'M380 356 C425 326 502 300 501 251 C497 199 255 244 260 169 C266 109 501 149 500 94 C497 40 291 54 221 19',
  'M380 356 C395 284 467 288 443 232 C423 184 358 191 367 147 C376 100 449 109 420 67 C397 30 370 29 362 4',
] as const;

function TreasureBurst({ rarity }: { rarity: ChestRarity }) {
  const paint = useId();
  return <div className="pandora-burst" aria-hidden="true">
    <svg className="pandora-beams" viewBox="0 0 760 440" preserveAspectRatio="none">
      <defs>
        <linearGradient id={paint} x1="0" y1="1" x2="0" y2="0" gradientUnits="objectBoundingBox">
          <stop stopColor="#fff0b8" stopOpacity=".94" />
          <stop offset=".34" stopColor="currentColor" stopOpacity=".65" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill={`url(#${paint})`}>
        <path d="M378 351 5 0 170 0 389 351Z" />
        <path d="M376 350 306 0 462 0 391 350Z" />
        <path d="M379 350 596 0 760 0 390 350Z" />
        {(rarity === 'Epic' || rarity === 'Legendary') && <path d="M375 353 174 0 237 0 386 350ZM385 352 533 0 591 0 393 355Z" opacity=".45" />}
      </g>
      <g className="pandora-ribbon-strokes" fill="none" strokeLinecap="round">
        {RIBBONS.slice(0, rarity === 'Legendary' ? 3 : rarity === 'Common' ? 1 : 2).map((d, i) => <g key={d}>
          <path d={d} pathLength="100" className="pandora-ribbon-glow" style={{ '--ribbon-delay': i * 75 + 'ms' } as CSSProperties} />
          <path d={d} pathLength="100" className="pandora-ribbon-core" style={{ '--ribbon-delay': i * 75 + 'ms' } as CSSProperties} />
        </g>)}
      </g>
    </svg>
    <div className="pandora-treasure">
      {Array.from({ length: LOOT_COUNT[rarity] }, (_, i) => {
        const size = 8 + (i * 7) % 13;
        return <svg key={i} viewBox="0 0 20 20" className="pandora-loot" style={{
          '--loot-x': (((i * 137.508) % 93) - 46.5) + 'cqw',
          '--loot-y': -(21 + (i * 23) % 50) + 'cqh',
          '--loot-wait': (i * 61 % 620) + 'ms',
          '--loot-size': size + 'px',
          '--loot-spin': ((i % 2 ? -1 : 1) * (255 + (i * 73) % 400)) + 'deg',
        } as CSSProperties}>
          {i % 9 === 0 ? <path d="M10 1 18 7 15 15 10 19 4 15 2 7Z" fill="#54c7b7" stroke="#cbfff3" strokeWidth="1.1" />
          : i % 7 === 0 ? <><rect x="4" y="1" width="12" height="18" rx="2" fill="#392442" stroke="#f3cc82" /><path d="M10 5 13 10 10 15 7 10Z" fill="#f6d08b" /></>
          : <><ellipse cx="10" cy="10" rx="7.3" ry="8.8" fill={i % 5 ? '#cf8f31' : '#9a9bac'} stroke={i % 5 ? '#ffe38a' : '#f0e9ff'} strokeWidth="1.5" /><ellipse cx="10" cy="10" rx="4.6" ry="6.5" fill="none" stroke={i % 5 ? '#ffe3a0' : '#ece8fd'} /><path d="M8 13 12 7" stroke="#fff7dc" opacity=".74" /></>}
        </svg>;
      })}
    </div>
  </div>;
}

/** The illuminated corners stay sharp as the reward panel changes size. */
function TreasureRewardFrame() {
  return <div className="pandora-reward-frame" aria-hidden="true">
    {[0, 1, 2, 3].map(corner => <svg key={corner} className="pandora-reward-corner" viewBox="0 0 36 36" fill="none">
      <path d="M2 33V13l5-5 7-6h19M6 26V15l8-8h12" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      <path d="M7 19c2-7 5-10 12-12M11 13l2-2 3 1-4 4Z" stroke="currentColor" strokeWidth=".85" strokeLinejoin="round" />
      <path d="m3 3 5 2-3 3-2-5Zm18 7 3-2 3 2-3 2ZM8 24l2-3 2 3-2 3Z" fill="currentColor" />
    </svg>)}
    <i className="pandora-frame-jewel" /><i className="pandora-frame-jewel" />
  </div>;
}

/** Play the full reveal for a reward the server has already granted. */
// --- REVEAL INSPECT ---
/** Tapping a found item's art toggles its effects, the same details the Inventory shows. */
function RevealInspect({ name, details, children }: { name: string; details: ReactNode; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();
  return <>
    <button type="button" className="shop-reward-sigil" aria-expanded={isOpen} aria-controls={detailsId}
      aria-label={(isOpen ? 'Hide ' : 'Show ') + name + ' effects'} onClick={() => setIsOpen(open => !open)}>{children}</button>
    {isOpen && <div className="shop-reward-details" id={detailsId}>{details}</div>}
  </>;
}

export function MysteryReveal({ reward, onClose, preview = false }: { reward: RevealReward; onClose: () => void; preview?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sounded = useRef(false);
  const continueButton = useRef<HTMLButtonElement>(null);
  const rarity = reward.kind === 'dailyPower' ? POWER_REVEAL_RARITY[reward.power.rarity] : reward.kind === 'jewelry' ? reward.rarity : reward.kind === 'card' ? shopCardRarity(reward.cardId) : reward.kind === 'gold' && reward.change > 0 ? reward.duplicateRarity ?? 'Legendary' : 'Rare';
  const bad = reward.kind === 'dailyPower' ? reward.power.benefit.kind === 'curse' : reward.kind === 'gold' ? reward.change <= 0 : reward.kind === 'run' && reward.effect !== 'lasting-vigor';
  const artifact = reward.kind === 'dailyPower' ? dailyPandoraArtifact(reward.power)
    : reward.kind === 'run' ? storyPandoraArtifact(reward.effect) : undefined;
  const worldCurse = reward.kind === 'run' ? worldCurseFor(reward.effect) : undefined;
  const runMark = reward.kind === 'run' && !worldCurse && reward.effect !== 'lasting-vigor' && reward.effect !== 'half-life-double-gold'
    ? CURSE_REVEAL_MARKS[reward.effect === 'relic-fever' ? 'fever' : reward.effect === 'gilded-shackles' ? 'shackles' : reward.effect === 'reckless-opening' ? 'opening' : 'blood'] : undefined;
  const dailyMark = reward.kind === 'dailyPower' && reward.power.benefit.kind === 'curse'
    ? CURSE_REVEAL_MARKS[reward.power.price?.kind === 'blood' ? 'blood' : reward.power.price?.stat === 'healingPercent' ? 'healing' : 'guard'] : undefined;
  const goldBreakdown = reward.kind === 'gold' && reward.rewardLevel
    ? pandoraGoldBreakdown(reward.rewardLevel, reward.duplicateRarity) : undefined;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  useEffect(() => {
    if (shown) {
      continueButton.current?.focus();
      if (!sounded.current) {
        sounded.current = true;
        if (bad) playSound('pandoraCurse', 1, rarity === 'Legendary' ? .88 : .72);
        else playAcquisitionSound(rarity);
      }
      return;
    }
    const duration = REVEAL_MS[rarity];
    const playing = [playSound('runeClick', .74, .46)];
    const seal = window.setTimeout(() => playing.push(playSound('cervielSeal', bad ? .76 : .97, .36)), duration * .26);
    const crack = window.setTimeout(() => playing.push(playSound('cervielCrack', .86, rarity === 'Legendary' ? .72 : .45)), duration * .59);
    const timer = window.setTimeout(() => setShown(true), duration);
    return () => { [seal, crack, timer].forEach(id => window.clearTimeout(id)); playing.forEach(stop => stop?.()); };
  }, [shown, rarity, bad]);

  return <dialog ref={dialog} className="shop-mystery" aria-label={PANDORA_BOX_NAME + ' reward'} data-daily={reward.kind === 'dailyPower' || undefined} data-rarity={rarity} data-curse={bad || undefined} data-opening={!shown || undefined} style={{ '--opening-time': REVEAL_MS[rarity] + 'ms' } as CSSProperties}
    onCancel={event => { event.preventDefault(); if (shown) onClose(); }}>
    {shown && <TreasureRewardFrame />}
    <p className="shop-mystery-label">{shown ? reward.kind === 'jewelry' || reward.kind === 'card' || reward.kind === 'world' ? 'You found' : 'The box has spoken' : PANDORA_BOX_NAME}</p>
    {shown
      ? <div className="shop-mystery-reward" role="status">
          {reward.kind === 'dailyPower' ? <>
            {artifact ? <div className="shop-reward-sigil"><PandoraArtifactArt icon={artifact.icon} className="size-full" /></div>
              : dailyMark ? <InkCurseSeal {...dailyMark}/> : <div className="shop-reward-sigil"><MysteryChest /></div>}
            <strong>{artifact?.name ?? borrowedBenefit(reward.power)}</strong>
            {artifact && <span>{artifact.effect}</span>}
            <span>{artifact ? rarity + ' Artifact · This run' : borrowedPrice(reward.power)}</span>
          </> : reward.kind === 'jewelry' ? <>
            <RevealInspect name={reward.name} details={<JewelryInfo id={reward.id} name={reward.name} slot={reward.slot} givenRarity={reward.rarity} compact />}>
              <ShopJewelryArt offer={reward} />
            </RevealInspect>
            <strong>{reward.name}</strong>
            <span><LegendaryText text={`${reward.rarity} ${reward.slot === 'amulet' ? 'Amulet' : 'Ring'}`} /></span>
          </> : reward.kind === 'card' ? <>
            <div className="shop-reward-card" aria-hidden="true" inert><CardView cardId={reward.cardId} /></div>
            <strong>{getCard(reward.cardId).name}</strong>
            <span>{shopCardRarity(reward.cardId)} Card{!preview && ' · Added to Hell Coffin'}</span>
          </> : reward.kind === 'world' ? <>
            <RevealInspect name={getItem(reward.item).name} details={<p className="shop-reward-item-text">{getItem(reward.item).description}</p>}>
              <WorldItemArt item={getItem(reward.item)} className="size-full" />
            </RevealInspect>
            <strong>{getItem(reward.item).name}</strong>
            {!preview && <span>Added to Inventory</span>}
          </> : reward.kind === 'gold' ? <>
            <div className="shop-reward-sigil"><GoldCoins /></div>
            <strong>{reward.change > 0 ? '+' : ''}{reward.change} Gold</strong>
            {goldBreakdown && <span>{goldBreakdown.base} base + {goldBreakdown.bonus} level bonus ({goldBreakdown.percent}%)</span>}
            <span>{reward.duplicateRarity ? 'Already owned: ' + reward.duplicateRarity + ' reward exchanged for Gold.' : reward.change > 0 ? 'A purse left for the next hand.' : reward.change < 0 ? 'The box took more than its price.' : 'No Gold left for the box to take.'}</span>
          </> : <>
            {artifact ? <div className="shop-reward-sigil"><PandoraArtifactArt icon={artifact.icon} className="size-full" /></div>
              : worldCurse ? <WorldSeal curse={worldCurse}/> : runMark ? <InkCurseSeal {...runMark}/> : <div className="shop-reward-sigil"><MysteryChest /></div>}
            <strong>{pandoraRunCopy(reward.effect).title}</strong>
            {artifact && <span>Artifact · Next conquest</span>}
            {worldCurse ? <WorldCurseEffects curse={worldCurse}/> : <span>{pandoraRunCopy(reward.effect).detail}</span>}
          </>}
        </div>
      : <div className="shop-mystery-opening" aria-hidden="true">
          <div className="pandora-seal"><MagicCircle complexity={rarity === 'Legendary' || rarity === 'Epic' ? 'complex' : 'large'} seed={83} color="var(--reveal-ink)" /></div>
          <div className="pandora-floor"><MagicCircle complexity="large" seed={31} placement="ground" color="var(--reveal-ink)" /></div>
          <TreasureBurst rarity={rarity} />
          <div className="pandora-chest-anchor"><MysteryChest /></div>
        </div>}
    {shown
      ? <button ref={continueButton} type="button" className="shop-mystery-action" onClick={onClose}>Continue</button>
      : <p className="shop-mystery-wait" role="status">The seal is breaking.</p>}
  </dialog>;
}
