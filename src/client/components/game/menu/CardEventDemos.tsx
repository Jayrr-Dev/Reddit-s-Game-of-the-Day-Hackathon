// --- ISOLATED DEVELOPER EVENT PROTOTYPES ---
// Each demo owns only temporary React state. Never write to a Story run or Album here.
import { EventActionCopy } from '../EncounterScene';
import { useState, type ReactNode } from 'react';
import { isTrapCard, TRAPS_ENABLED } from '../../../../shared/game/trapAvailability';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { IMBUE_CARDS } from '../../../../shared/game/carryCards';
import { canImbueOnto, imbueEffectsOf } from '../../../../shared/game/imbue';
import type { CardRarity, Imbue } from '../../../../shared/game/types';
import { EventRuleText } from '../EventRuleText';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import forgePlate from '../../../assets/terrain/blacksmith-interior.webp';
import hell from '../../../assets/npcs/sin-lair-pride.webp';
import { eventIllustration } from './eventIllustrations';
import { CardView } from '../CardView';
import { SinShop } from '../SinShop';
import { shopCardRarity } from '../../../../shared/game/ringShop';

type DemoProps = { onClose: () => void };
const SAMPLE_DECK = [
  'arcaneBolt', 'boneWard', 'ruin', 'thornMail', 'bloodlust', 'cycloneCleave',
  'frostBolt', 'bulkSmash', 'bloodPact', 'emberParry',
] as const satisfies readonly CardId[];
const FORGE_DECK = ['ruin', 'frostBolt', 'boneWard'] as const satisfies readonly CardId[];
const SACRIFICE_DECK = ['arcaneBolt', 'boneWard', 'ruin', 'thornMail', 'cataclysm', 'cycloneCleave'] as const satisfies readonly CardId[];
const SACRIFICE_GOLD: Record<CardRarity, number> = {
  basic: 10, common: 20, uncommon: 35, rare: 60, epic: 100, legendary: 160,
};

function CardDemoFrame({ onClose, title, detail, children, art }: DemoProps & {
  title: string;
  detail: string;
  art?: string;
  children: ReactNode;
}) {
  return <section className="demo-table event-prototype" aria-label={title}>
    <header className="demo-table-heading">
      <span>Free demo</span>
      <h1>{title}</h1>
      <p><EventRuleText text={detail}/></p>
    </header>
    {art && <ProgressiveImg className="event-prototype-plate" src={art} alt="" />}
    {children}
    <div className="event-prototype-actions demo-table-actions">
      <button type="button" onClick={onClose}>Back to Events</button>
    </div>
  </section>;
}

function CardChoices({ cards, active, onSelect, hints }: {
  cards: readonly CardId[];
  active: CardId | null;
  onSelect: (card: CardId) => void;
  hints?: (card: CardId) => string;
}) {
  return <div className="event-prototype-choices">
    {cards.map(id => <div key={id} className="event-prototype-card-option" data-selected={active === id || undefined}>
      <CardView cardId={id} size="offer" selected={active === id} onClick={() => onSelect(id)} />
      {hints && <p><EventRuleText text={hints(id)}/></p>}
    </div>)}
  </div>;
}

function formatRarity(id: CardId) {
  const rarity = getCard(id).rarity;
  return rarity[0]!.toUpperCase() + rarity.slice(1);
}

function forgeOptions(card: CardId): { id: CardId; imbues: Imbue[] }[] {
  return IMBUE_CARDS.flatMap(id => {
    const effects = imbueEffectsOf(id);
    const imbues: Imbue[] = [];
    for (const { gift } of effects) {
      if (!canImbueOnto(gift, card, imbues)) return [];
      imbues.push({ gift });
    }
    return imbues.length ? [{ id, imbues }] : [];
  });
}

const FORGE_OPTIONS = new Map(FORGE_DECK.map(id => [id, forgeOptions(id)] as const));
type ForgeCard = typeof FORGE_DECK[number];

export function AncientForgeDemo({ onClose }: DemoProps) {
  const [selected, setSelected] = useState<ForgeCard | null>(null);
  const [result, setResult] = useState<{ card: CardId; imbue: CardId; gifts: readonly Imbue[] } | null>(null);
  const forge = () => {
    if (!selected || result) return;
    const options = FORGE_OPTIONS.get(selected) ?? [];
    const draw = options[Math.floor(Math.random() * options.length)];
    if (draw) setResult({ card: selected, imbue: draw.id, gifts: draw.imbues });
  };
  return <CardDemoFrame onClose={onClose} title="Ancient Forge" art={eventIllustration('ancient-forge') ?? forgePlate}
    detail="Choose a card. The forge applies one random Imbue that fits it.">
    {result
      ? <div className="event-prototype-result" role="status">
        <p><strong>{getCard(result.imbue).name}</strong> was applied to {getCard(result.card).name}.</p>
        <div className="event-prototype-choices"><CardView cardId={result.card} size="offer" imbues={result.gifts} isPreview /></div>
      </div>
      : <CardChoices cards={FORGE_DECK} active={selected} onSelect={id => {
        if (FORGE_DECK.includes(id as ForgeCard)) setSelected(id as ForgeCard);
      }} />}
    <div className="event-prototype-actions demo-table-actions">
      {result
        ? <button type="button" onClick={() => { setSelected(null); setResult(null); }}>Reset forge</button>
        : <button type="button" disabled={!selected} onClick={forge}><EventActionCopy title="Roll an Imbue" detail="Give the old forge one more spark."/></button>}
    </div>
  </CardDemoFrame>;
}

function dealHellHole(): CardId[] {
  const deck: CardId[] = [...SAMPLE_DECK];
  const dealt: CardId[] = [];
  while (dealt.length < 5) {
    const index = Math.floor(Math.random() * deck.length);
    dealt.push(deck.splice(index, 1)[0]!);
  }
  return dealt;
}

export function HellHoleDemo({ onClose }: DemoProps) {
  const [offered, setOffered] = useState(dealHellHole);
  const [selected, setSelected] = useState<CardId | null>(null);
  const [transferred, setTransferred] = useState<CardId | null>(null);
  const [deck, setDeck] = useState<readonly CardId[]>(SAMPLE_DECK);
  const transfer = () => {
    if (!selected || transferred || !offered.includes(selected)) return;
    setTransferred(selected);
    setDeck(current => current.filter(id => id !== selected));
  };
  const reset = () => {
    setOffered(dealHellHole());
    setDeck(SAMPLE_DECK);
    setSelected(null);
    setTransferred(null);
  };
  return <CardDemoFrame onClose={onClose} title="Hell Hole" art={eventIllustration('hell-hole') ?? hell}
    detail="Five random cards from this deck. Send one straight to your Album and lose it from the run.">
    <p>Sample run deck: <strong>{deck.length} cards</strong> · Sample Album: <strong>{transferred ? '1 card' : 'empty'}</strong></p>
    {transferred
      ? <div className="event-prototype-result" role="status">
        <p><strong>{getCard(transferred).name}</strong> moved from your sample deck to your sample Album.</p>
        <div className="event-prototype-choices"><CardView cardId={transferred} size="offer" isPreview /></div>
      </div>
      : <CardChoices cards={offered} active={selected} onSelect={setSelected} />}
    <div className="event-prototype-actions demo-table-actions">
      <button type="button" onClick={reset}>{transferred ? 'Reset demo' : 'Deal five again'}</button>
      {!transferred && <button type="button" onClick={transfer} disabled={!selected}><EventActionCopy title="Send to Album" detail="Slip it between the waiting pages."/></button>}
    </div>
  </CardDemoFrame>;
}

export function CardSacrificeDemo({ onClose }: DemoProps) {
  const [selected, setSelected] = useState<CardId | null>(null);
  const [offered, setOffered] = useState<CardId | null>(null);
  const [deck, setDeck] = useState<readonly CardId[]>(SACRIFICE_DECK);
  const sacrifice = () => {
    if (!selected || offered || !deck.includes(selected)) return;
    setOffered(selected);
    setDeck(current => current.filter(id => id !== selected));
  };
  return <CardDemoFrame onClose={onClose} title="Card Sacrifice"
    detail="Give up one card for the rest of the run. The rarer it is, the greater the reward.">
    <p>Sample run deck: <strong>{deck.length} cards</strong> · Reward: <strong><EventRuleText text={(offered ? SACRIFICE_GOLD[getCard(offered).rarity] : 0) + ' Gold'}/></strong></p>
    {offered
      ? <div className="event-prototype-result" role="status">
        <p><strong>{getCard(offered).name}</strong> was removed from the sample deck. <EventRuleText text={'You gained ' + SACRIFICE_GOLD[getCard(offered).rarity] + ' Gold.'}/></p>
      </div>
      : <CardChoices cards={deck} active={selected} onSelect={setSelected}
        hints={id => formatRarity(id) + ' · ' + SACRIFICE_GOLD[getCard(id).rarity] + ' Gold'} />}
    <div className="event-prototype-actions demo-table-actions">
      {offered
        ? <button type="button" onClick={() => { setSelected(null); setOffered(null); setDeck(SACRIFICE_DECK); }}>Reset sacrifice</button>
        : <button type="button" onClick={sacrifice} disabled={!selected}><EventActionCopy title="Sacrifice card" detail="Set it in the hollow of the stone."/></button>}
    </div>
  </CardDemoFrame>;
}

const CASKWRIGHT_STOCK = ['explodingBarrel', 'spikeTrap', 'snareTrap', 'emberTrap'] as const satisfies readonly CardId[];
type CaskwrightCard = typeof CASKWRIGHT_STOCK[number];
const CASKWRIGHT_GOLD: Record<CaskwrightCard, number> = {
  explodingBarrel: 45, spikeTrap: 25, snareTrap: 25, emberTrap: 35,
};
const CASKWRIGHT_PURSE = 60;
const CASKWRIGHT_GREETINGS = [
  'Gold first. Then tell me where you want it delivered.',
  'You look like you need a problem that fits in a barrel.',
  'See the red mark? Keep that end away from your boots.',
] as const;
const CASKWRIGHT_REPLIES: Record<CaskwrightCard, string> = {
  explodingBarrel: 'Carry it upright. If it starts ticking, set it down gently.',
  spikeTrap: 'Bury it level with the dirt. Nothing gives it away faster than a lump.',
  snareTrap: 'Pull from the long end. Unless you meant to catch yourself.',
  emberTrap: 'That one keeps a coal through rain. Don’t store it near the straw.',
};

function dealCaskwrightStock(): CaskwrightCard[] {
  const remaining = CASKWRIGHT_STOCK.slice(1).filter(id => TRAPS_ENABLED || !isTrapCard(id));
  return ['explodingBarrel', ...Array.from({ length: Math.min(2, remaining.length) }, () =>
    remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0]!)];
}

/** Uses the Story shop counter with face-up stock and a temporary purse. */
export function CaskwrightDemo({ onClose }: DemoProps) {
  const [stock] = useState(dealCaskwrightStock);
  const [greeting] = useState(() => CASKWRIGHT_GREETINGS[Math.floor(Math.random() * CASKWRIGHT_GREETINGS.length)]!);
  const [purchases, setPurchases] = useState<readonly CaskwrightCard[]>([]);
  const gold = CASKWRIGHT_PURSE - purchases.reduce((sum, card) => sum + CASKWRIGHT_GOLD[card], 0);
  const art = eventIllustration('caskwright-devilman') ?? eventIllustration('caskwright') ?? forgePlate;
  const last = purchases.at(-1);
  function buy(index: number) {
    const entry = stock[index];
    if (!entry) return;
    setPurchases(current => {
      const balance = CASKWRIGHT_PURSE - current.reduce((sum, card) => sum + CASKWRIGHT_GOLD[card], 0);
      return current.includes(entry) || CASKWRIGHT_GOLD[entry] > balance ? current : [...current, entry];
    });
  }
  return <SinShop merchant="sloth" skin="caskwright" title="The Caskwright" displayCards
    greeting={last ? CASKWRIGHT_REPLIES[last] : greeting}
    art={<ProgressiveImg className="sin-shop-source" src={art} alt="" />} gold={gold}
    offers={stock.map(id => purchases.includes(id) ? null : { kind: 'card', id, name: getCard(id).name,
      rarity: shopCardRarity(id), price: CASKWRIGHT_GOLD[id] })}
    canBuy={offer => offer.price <= gold} onBuy={buy} onLeave={onClose}
    result={last && getCard(last).name + ' bought.'}/>;
}
