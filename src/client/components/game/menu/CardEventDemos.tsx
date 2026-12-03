// --- ISOLATED DEVELOPER EVENT PROTOTYPES ---
// Each demo owns only temporary React state. Never write to a Story run or Album here.
import { useState, type ReactNode } from 'react';
import { getCard, type CardId } from '../../../../shared/game/cards';
import { IMBUE_CARDS } from '../../../../shared/game/carryCards';
import { canImbueOnto, imbueEffectsOf } from '../../../../shared/game/imbue';
import type { CardRarity, Imbue } from '../../../../shared/game/types';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import forgePlate from '../../../assets/terrain/blacksmith-interior.webp';
import hell from '../../../assets/npcs/sin-lair-pride.webp';
import { eventIllustration } from './eventIllustrations';
import { CardView } from '../CardView';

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
      <p>{detail}</p>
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
      {hints && <p>{hints(id)}</p>}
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
        : <button type="button" disabled={!selected} onClick={forge}>Roll an Imbue</button>}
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
      {!transferred && <button type="button" onClick={transfer} disabled={!selected}>Send to Album</button>}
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
    <p>Sample run deck: <strong>{deck.length} cards</strong> · Reward: <strong>{offered ? SACRIFICE_GOLD[getCard(offered).rarity] : 0} Gold</strong></p>
    {offered
      ? <div className="event-prototype-result" role="status">
        <p><strong>{getCard(offered).name}</strong> was removed from the sample deck. You gained {SACRIFICE_GOLD[getCard(offered).rarity]} Gold.</p>
      </div>
      : <CardChoices cards={deck} active={selected} onSelect={setSelected}
        hints={id => formatRarity(id) + ' · ' + SACRIFICE_GOLD[getCard(id).rarity] + ' Gold'} />}
    <div className="event-prototype-actions demo-table-actions">
      {offered
        ? <button type="button" onClick={() => { setSelected(null); setOffered(null); setDeck(SACRIFICE_DECK); }}>Reset sacrifice</button>
        : <button type="button" onClick={sacrifice} disabled={!selected}>Sacrifice card</button>}
    </div>
  </CardDemoFrame>;
}

const CASKWRIGHT_STOCK = ['explodingBarrel', 'spikeTrap', 'snareTrap', 'emberTrap'] as const satisfies readonly CardId[];
type CaskwrightCard = typeof CASKWRIGHT_STOCK[number];
const CASKWRIGHT_GOLD: Record<CaskwrightCard, number> = {
  explodingBarrel: 45, spikeTrap: 25, snareTrap: 25, emberTrap: 35,
};
const CASKWRIGHT_PURSE = 60;

function dealCaskwrightStock(): CaskwrightCard[] {
  const remaining = CASKWRIGHT_STOCK.slice(1);
  return ['explodingBarrel', ...Array.from({ length: 2 }, () =>
    remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0]!)];
}

export function CaskwrightDemo({ onClose }: DemoProps) {
  const [stock, setStock] = useState(dealCaskwrightStock);
  const [selected, setSelected] = useState<CaskwrightCard | null>(null);
  const [purchase, setPurchase] = useState<CaskwrightCard | null>(null);
  const cost = selected ? CASKWRIGHT_GOLD[selected] : 0;
  const gold = CASKWRIGHT_PURSE - (purchase ? CASKWRIGHT_GOLD[purchase] : 0);
  const buy = () => {
    if (!selected || purchase || cost > gold) return;
    setPurchase(selected);
  };
  const reset = () => { setStock(dealCaskwrightStock()); setSelected(null); setPurchase(null); };
  return <CardDemoFrame onClose={onClose} title="The Caskwright" art={eventIllustration('caskwright-devilman') ?? eventIllustration('caskwright') ?? forgePlate}
    detail={'A horned devilman waves you over to a cart full of barrels and traps. “Gold first. Then tell me where you want it delivered.”'}>
    <div className="event-prototype-result" role="status">
      <p>Demo purse: <strong>{gold} Gold</strong> · Sample run deck: <strong>{SAMPLE_DECK.length + (purchase ? 1 : 0)} cards</strong></p>
      {purchase && <p>Bought <strong>{getCard(purchase).name}</strong> for {CASKWRIGHT_GOLD[purchase]} Gold. It was added to the sample run deck.</p>}
    </div>
    {purchase
      ? <CardView cardId={purchase} size="offer" isPreview />
      : <CardChoices cards={stock} active={selected} onSelect={id => {
        const entry = stock.find(candidate => candidate === id);
        if (entry) setSelected(entry);
      }} hints={id => { const entry = stock.find(candidate => candidate === id); return entry ? CASKWRIGHT_GOLD[entry] + ' Gold' : ''; }} />}
    <div className="event-prototype-actions">
      {purchase
        ? <button type="button" onClick={reset}>Reset trader</button>
        : <><button type="button" onClick={buy} disabled={!selected || cost > gold}>
          {selected ? 'Buy for ' + cost + ' Gold' : 'Choose a Utility card'}</button>
          <button type="button" onClick={onClose}>Leave</button></>}
    </div>
  </CardDemoFrame>;
}
