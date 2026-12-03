// --- DEV EVENTS TAB ---
import { useLayoutEffect, useRef, useState } from 'react';
import { HELL_GIFT_POOLS, hellGiftCategory } from '../../../../shared/game/hellArtifacts';
import ruins from '../../../assets/terrain/ancient-ruins.webp';
import forge from '../../../assets/terrain/blacksmith-interior.webp';
import shrine from '../../../assets/terrain/monastery.webp';
import crypt from '../../../assets/terrain/dungeon.webp';
import grave from '../../../assets/terrain/birch-grove.webp';
import bridge from '../../../assets/terrain/river-bridge.webp';
import forest from '../../../assets/terrain/elven-forest.webp';
import highlands from '../../../assets/terrain/mountain-pass.webp';
import roadside from '../../../assets/terrain/wayside-road.webp';
import { ProgressiveImg } from '../../ui/ProgressiveImage';
import hell from '../../../assets/npcs/sin-lair-pride.webp';
import vault from '../../../assets/terrain/boss/secret/gilded-vault.webp';
import eventAltar from '../../../assets/terrain/event-dark-altar.webp';
import eventPandora from '../../../assets/terrain/event-pandoras-box.webp';
import eventCache from '../../../assets/terrain/event-card-cache.webp';
import eventDoorIntoGold from '../../../assets/terrain/event-door-into-gold.webp';
import eventReliquary from '../../../assets/terrain/event-unclaimed-reliquary.webp';
import eventPilgrimHearth from '../../../assets/terrain/event-pilgrim-hearth.webp';
import eventDruidSeed from '../../../assets/terrain/event-druid-seed.webp';
import eventStarFragment from '../../../assets/terrain/event-star-fragment.webp';
import eventBenny from '../../../assets/terrain/event-frostbound-benny.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from '../EncounterScene';
import hellFallArt from '../../../assets/terrain/event-plates/fall-back-to-hell.webp';
import { FallToHellPreview } from './FallToHellPreview';
import { CardView } from '../CardView';
import { InnIllustration } from '../VillageInterior';
import { CampfireIllustration } from '../CampfireIllustration';
import { SectionHeading } from '../SectionHeading';
import { SinRoomArt } from '../SinRoomArt';
import { SinShop, sinMerchant } from '../SinShop';
import { isWorldStockMerchant, rollRoamingSlothStock, rollSinCurioStock } from '../../../../shared/game/sinCurios';
import { hashSeed } from '../../../../shared/game/rng';
import { HELL_HOSTS, openingLairPlate, sinFromRoomArt } from '../../../content/sinScenes';
import { useSinOpeningAmbience } from '../../../lib/sinOpeningAmbience';
import { DEV_EVENTS, EVENT_RARITIES, EVENT_TYPES, EVENT_TYPE_COPY, isEventDraft, type DevEvent } from './devEvents';
import { EventDemoThumb, EventMiniGame, type EventDemo } from './EventMiniGame';
import { EventIcon } from './EventIcon';
import { WishingWellDemo, DireCoinflipDemo } from './FortuneEventDemos';
import { AncientForgeDemo, HellHoleDemo, CaskwrightDemo } from './CardEventDemos';
import { MysteriousKeyDemo, HexVaultKeyDemo } from './KeyEventDemos';
import { LittleMatchGirlDemo, LustElixirChainDemo } from './ChainedEventDemos';
import snowfield from '../../../assets/terrain/snowfield.webp';
import frozenLake from '../../../assets/terrain/frozen-lake.webp';
import iceCave from '../../../assets/terrain/ice-cave.webp';
import marsh from '../../../assets/terrain/marsh.webp';
import cathedral from '../../../assets/terrain/cathedral-nave.webp';
import mine from '../../../assets/terrain/mines.webp';
import dwarfForge from '../../../assets/terrain/dwarf-forge-hall.webp';
import starfall from '../../../assets/terrain/starfall-plateau.webp';
import dunes from '../../../assets/terrain/dune-sea.webp';
import oasis from '../../../assets/terrain/oasis.webp';
import roost from '../../../assets/terrain/dragon-roost.webp';
import { WrathQuestPreview } from './WrathQuestPreview';
import { GreedGamingHallPreview } from './GreedGamingHallPreview';
import { CardOfferingPreview } from './CardOfferingPreview';
import lustLair from '../../../assets/npcs/sin-lair-lust.webp';
import { EVENT_RARITY_ODDS, rollEventRarity, type EventRarityRoll } from './eventRarityRoll';
import { draftEventIllustration, eventIllustration } from './eventIllustrations';
import { villainChoiceOutcome } from './eventReviewDrafts';
import './eventLibrary.css';

const ROLL_REGIONS = [...new Set(DEV_EVENTS.flatMap(event =>
  isEventDraft(event.id) && event.type === 'Region' && event.location ? [event.location] : []))];

function EventRarityPreview({ onOpen }: { onOpen: (event: DevEvent) => void }) {
  const [region, setRegion] = useState(ROLL_REGIONS[0] ?? '');
  const [result, setResult] = useState<EventRarityRoll>();
  const roll = () => {
    const pool = DEV_EVENTS.filter(event => isEventDraft(event.id) &&
      (event.type === 'Global' || (event.type === 'Region' && event.location === region)));
    setResult(rollEventRarity(pool, Math.random(), Math.random()));
  };
  return <details className="dev-event-roll">
    <summary>Event rarity and test roll</summary>
    <p>{EVENT_RARITY_ODDS.map(([tier, odds]) => tier + ' ' + odds + '%').join(' · ')}</p>
    <p>Rolls a rarity first, then an eligible regional or global draft. Empty tiers fall back to a lower tier. Area events and Triggered quests do not roll here. Preview only.</p>
    <div className="dev-event-filters">
      <label>Roll region<select value={region} onChange={event => {setRegion(event.currentTarget.value); setResult(undefined);}}>
        {ROLL_REGIONS.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <button type="button" onClick={roll}>Roll event</button>
      {result?.event && <button type="button" onClick={() => { if (result.event) onOpen(result.event); }}>Open rolled preview</button>}
    </div>
    {result && <p role="status">Rolled {result.tier}. {result.event
      ? result.event.title + (result.event.rarity === result.tier ? '.' : ' (' + result.event.rarity + ' fallback).')
      : 'No eligible event in this tier or below.'}</p>}
  </details>;
}

const ART: Readonly<Record<string,string>> = { ruins, forge, shrine, cache:crypt, grave, vault, pandora:crypt, bridge, forest, highlands, roadside, hell, snow:snowfield, frozenLake, iceCave, marsh, cathedral, mine, dwarfForge, starfall, dunes, oasis, roost, summit:highlands };

const EVENT_PLATES: Readonly<Record<string,string>> = {
  altar: eventAltar, pandora: eventPandora, 'vault-cache': eventCache,
  'greed-bargain': eventDoorIntoGold, reliquary: eventReliquary, 'pilgrim-hearth': eventPilgrimHearth,
  'druid-seed': eventDruidSeed, 'star-fragment': eventStarFragment,
  'frostbound-benny': eventBenny, 'fall-back-to-hell': hellFallArt,
};

const PROTOTYPES = {
  'fall-back-to-hell': { title: 'Fall Back to Hell', Component: FallToHellPreview, art: hellFallArt },
  'little-match-girl': { title: 'The Little Match Girl', Component: LittleMatchGirlDemo, art: eventIllustration('little-match-girl-clue') ?? snowfield },
  'lust-angel-heart': { title: 'Lust’s Angel Heart', Component: LustElixirChainDemo, art: lustLair },
  'caskwright': { title: 'The Caskwright', Component: CaskwrightDemo, art: eventIllustration('caskwright-devilman') ?? eventIllustration('caskwright') ?? forge },
  'wishing-well': { title: 'Wishing Well', Component: WishingWellDemo, art: eventIllustration('wishing-well') ?? shrine },
  'dire-coinflip': { title: 'Dire Coinflip', Component: DireCoinflipDemo, art: eventIllustration('dire-coinflip') ?? eventDoorIntoGold },
  'ancient-forge': { title: 'Ancient Forge', Component: AncientForgeDemo, art: eventIllustration('ancient-forge') ?? forge },
  'hell-hole': { title: 'Hell Hole', Component: HellHoleDemo, art: eventIllustration('hell-hole') ?? hell },
  'card-sacrifice': { title: 'Card Sacrifice', Component: CardOfferingPreview, art: eventIllustration('card-offering') ?? eventAltar },
  'mysterious-key': { title: 'Mysterious Key', Component: MysteriousKeyDemo, art: eventIllustration('mysterious-key') ?? ruins },
  'hex-vault-key': { title: 'Mysterious Key II', Component: HexVaultKeyDemo, art: eventIllustration('mysterious-key-2') ?? roadside },
} as const;

type PrototypeId = keyof typeof PROTOTYPES;
type DemoId = EventDemo | PrototypeId;
const prototypeFor = (id: DemoId) => Object.hasOwn(PROTOTYPES, id) ? PROTOTYPES[id as PrototypeId] : undefined;

const DEMOS: readonly { id: DemoId; title: string }[] = [
  ...Object.entries(PROTOTYPES).map(([id, event]) => ({ id: id as PrototypeId, title: event.title })),
  {id:'wheel',title:'Wheel of Fortune'},
  {id:'reels',title:'Three-Reel Slot Machine'},
  {id:'card-reels',title:'Card Slot Machine'},
  {id:'card-grid',title:'3×3 Card Slot Machine'},
  {id:'coin',title:'Coin Flip'},
  {id:'card-altar',title:'Card Altar'},
] as const;

/** Decorative smithy glyphs, kept apart from the encounter copy. */
function SmithChoiceIcon({ kind }: { kind: 'cards' | 'box' | 'door' }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.45"
    strokeLinecap="round" strokeLinejoin="round" focusable="false">
    {kind === 'cards' && <>
      <path d="M10 6 4 8l4 20 6-1" fill="#77492f"/>
      <path d="M11 4h14v23H11z" fill="#674433"/>
      <path d="M18 9l1.5 4.2 4.2 1.8-4.2 1.8L18 21l-1.5-4.2-4.2-1.8 4.2-1.8L18 9Z" fill="#eec27e" stroke="none"/>
    </>}
    {kind === 'box' && <>
      <path d="m5 13 5-6h12l5 6v12H5z" fill="#754d36"/>
      <path d="M5 13h22M9 7v6m14-6v6M9 17v8m14-8v8"/>
      <path d="m16 14 3 3-3 3-3-3z" fill="#edbc78"/>
    </>}
    {kind === 'door' && <>
      <path d="M7 26h18M9 26V13l3-5 4-3 4 3 3 5v13" fill="#674433"/>
      <path d="M16 16h13m-4-4 4 4-4 4" />
    </>}
  </svg>;
}

/** Revised cast drafts get their own plate; the old cast remains archived. */
function plateForEvent(event: DevEvent): string | undefined {
  if (event.id.startsWith('regional-draft-') && event.character) {
    const stem = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return eventIllustration(stem + '-cast');
  }
  return draftEventIllustration(event.id) ?? EVENT_PLATES[event.id];
}

/** Selects the same scene for the thumbnail and the full-screen preview. */
function EventArt({ event, tile=false }: { event: DevEvent; tile?: boolean }) {
  const plate = plateForEvent(event);
  if (!plate && event.art === 'inn') return <InnIllustration/>;
  if (!plate && event.art === 'campfire') return <CampfireIllustration tile={tile}/>;
  const sin = sinFromRoomArt(event.art);
  if (sin) return <SinRoomArt sin={sin} tile={tile}/>;
  const src = plate ?? ART[event.art] ?? event.art;
  return tile ? <ProgressiveImg src={src} alt="" loading="lazy" decoding="async"/> : <EncounterImage src={src}/>;
}

/** Preview choices explain their outcomes without changing a game, unlock, or save. */
function previewShopStock(merchant: NonNullable<ReturnType<typeof sinMerchant>>) {
  if (merchant === 'sloth') return rollRoamingSlothStock(400, hashSeed('dev-roadside-sloth'));
  let stock = rollSinCurioStock(merchant, 400, hashSeed('dev-shop-preview:' + merchant));
  if (!isWorldStockMerchant(merchant)) return stock;
  for (let attempt = 0; attempt < 80; attempt++) {
    const candidate = rollSinCurioStock(merchant, 400, hashSeed('dev-rare-stock:' + merchant + ':' + attempt), true, true, [], {});
    if (candidate.some(offer => offer.kind === 'world')) {
      stock = candidate;
      break;
    }
  }
  return stock;
}

function EventPreview({ event, onClose }: { event: DevEvent; onClose: () => void }) {
  const [result, setResult] = useState<string>();
  const [hostIndex, setHostIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  const merchant = sinMerchant(sinFromRoomArt(event.art));
  const previewStock = merchant ? previewShopStock(merchant) : undefined;
  const host = event.id === 'hell-artifacts' ? HELL_HOSTS[hostIndex] : undefined;
  useSinOpeningAmbience(host?.id);
  const choices = host ? HELL_GIFT_POOLS[host.id].map(gift => ({
    label: gift.name + ' · ' + hellGiftCategory(gift), detail: gift.detail,
  })) : event.choices;
  return <dialog ref={dialog} className="dev-event-preview" data-event-art={event.art}
    data-event-plate={(plateForEvent(event)) ? 'left-subject' : undefined}
    aria-label={event.title + ' event preview'}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar">
      <button type="button" onClick={onClose} autoFocus>Back to events</button>
      <span>Dev preview · No run changes{previewStock?.some(offer => offer.kind === 'world') && ' · Sample rare stock'}</span>
      {result && <button type="button" onClick={() => setResult(undefined)}>Reset preview</button>}
    </div>
    {merchant && previewStock ? <SinShop merchant={merchant} title={event.title} preview roaming={merchant === 'sloth'} art={<SinRoomArt sin={merchant} roaming={merchant === 'sloth'}/>}
      offers={previewStock}/> : <EncounterScene title={event.title} kicker={event.rarity}
      art={host ? openingLairPlate(host.id) ? <SinRoomArt sin={host.id} opening openingLine={host.line} />
        : <ProgressiveImg className="encounter-image sin-opening-art" data-source-side={host.side}
          src={host.backdrop} alt="" style={{objectPosition: host.focus + ' center'}}/>
        : <EventArt event={event}/>}
      description={<>
        <p>{event.description}</p>
        {host ? <>
          <p><strong>{host.lair}</strong></p>
          <p className={openingLairPlate(host.id) ? "sin-opening-fallback" : undefined}>{host.line}</p>
          <label className="dev-event-host">Preview host
            <select value={hostIndex} onChange={change => { setHostIndex(Number(change.currentTarget.value)); setResult(undefined); }}>
              {HELL_HOSTS.map((entry,index) => <option key={entry.name} value={index}>{entry.name}</option>)}
            </select>
          </label>
        </> : null}
      </>}
      result={result && <span>Preview: {result}</span>}>
      {event.curio?.room.fixedCard && <div className="encounter-reward-card" aria-label="Card found"><CardView cardId={event.curio.room.fixedCard} size="offer" isPreview /></div>}
      {choices.map((choice, index) => <EncounterChoice key={choice.label} label={choice.label} detail={choice.detail}
        icon={event.id === 'village-1' ? <SmithChoiceIcon kind={index === 0 ? 'cards' : index === 1 ? 'box' : 'door'}/> : undefined}
        onClick={() => setResult(villainChoiceOutcome(event.id, index) ?? choice.detail)}/>)}
    </EncounterScene>}
  </dialog>;
}

/** Isolate a free demo in the same full-screen dialog as other event previews. */
function DemoPreview({ kind, onClose }: { kind: DemoId; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const Prototype = prototypeFor(kind)?.Component;
  const name = DEMOS.find(entry => entry.id === kind)?.title;
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="dev-event-preview" aria-label={name + ' demo'}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar"><button type="button" onClick={onClose} autoFocus>Back to events</button>{Prototype && <span>Sample run only · No saved changes</span>}</div>
    {Prototype ? <Prototype onClose={onClose}/> : <>
      <ProgressiveImg className="event-prototype-plate" src={kind === 'card-altar' ? eventAltar
        : kind === 'coin' ? eventIllustration('dire-coinflip') ?? eventDoorIntoGold
        : eventIllustration('greeds-gaming-hall') ?? eventDoorIntoGold} alt="" />
      <EventMiniGame kind={kind as EventDemo}/>
    </>}
  </dialog>;
}

/** A read-only roster of currently implemented encounters and their review rarity. */
export function EventLibrary() {
  const [active, setActive] = useState<DevEvent>();
  const [demo, setDemo] = useState<DemoId>();
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('All');
  if (demo) return <DemoPreview kind={demo} onClose={() => setDemo(undefined)}/>;
  if (active?.id === 'global-draft-greeds-gaming-hall') return <GreedGamingHallPreview onClose={() => setActive(undefined)}/>;
  if (active?.id === 'fall-back-to-hell') return <DemoPreview kind="fall-back-to-hell" onClose={() => setActive(undefined)} />;
  if (active?.id === 'sin-wrath') return <WrathQuestPreview onClose={() => setActive(undefined)}/>;
  if (active) return <EventPreview key={active.id} event={active} onClose={() => setActive(undefined)}/>;
  const needle = query.trim().toLowerCase();
  const rows = DEV_EVENTS.filter(event => (tier === 'All' || event.rarity === tier)
    && [event.title,event.character,event.location,event.type].some(value => value?.toLowerCase().includes(needle)));
  const demos = tier === 'All' ? DEMOS.filter(entry => entry.title.toLowerCase().includes(needle)) : [];
  return <section className="dev-event-library" aria-label="Event library">
    <header>
      <h2>Event library</h2>
      <p>Preview the scene, its choices, and what each one does. Rarities here are review tiers; they don’t change encounter odds.</p>
      <div className="dev-event-filters">
        <label>Search events<input value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder="Title, character, or location"/></label>
        <label>Rarity<select value={tier} onChange={event => setTier(event.currentTarget.value)}>
          {['All', ...EVENT_RARITIES].map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
    </header>
    <EventRarityPreview onOpen={setActive}/>
    {demos.length > 0 && <section className="dev-event-group" aria-label="Playable demos">
      <SectionHeading>Playable demos</SectionHeading>
      <ul>{demos.map(entry => <li key={entry.id}>
        <button type="button" aria-label={'Play ' + entry.title} onClick={() => setDemo(entry.id)}>
          <span className="dev-event-thumb">{prototypeFor(entry.id) ? <ProgressiveImg src={prototypeFor(entry.id)!.art} alt="" loading="lazy"/> : <EventDemoThumb kind={entry.id as EventDemo}/>}</span>
          <span className="dev-event-card-copy"><span className="dev-event-rarity">{prototypeFor(entry.id) ? 'Prototype' : 'Free demo'}</span><strong>{entry.title}</strong></span>
        </button>
      </li>)}</ul>
    </section>}
    {rows.length === 0 && demos.length === 0 && <p>No events match those filters.</p>}
    {EVENT_TYPES.map(type => {
      const group = rows.filter(event => event.type === type);
      if (!group.length && (needle || tier !== 'All')) return null;
      return <section key={type} className="dev-event-group" aria-label={type + ' events'}>
        <SectionHeading>{type} ({group.length})</SectionHeading>
        <p>{EVENT_TYPE_COPY[type]}</p>
        <ul>{group.map(event => <li key={event.id}>
          <button type="button" aria-label={'Preview ' + event.title} onClick={() => setActive(event)}>
            <span className="dev-event-thumb" aria-hidden="true"><EventArt event={event} tile/>
              <EventIcon eventId={event.id}/>
            </span>
            <span className="dev-event-card-copy"><span className="dev-event-rarity" data-tier={event.rarity}>{event.rarity}{isEventDraft(event.id) && ' · Draft'}</span>
              <strong>{event.title}</strong>
              {event.location && <small>{event.location}</small>}
            </span>
          </button>
        </li>)}</ul>
      </section>;
    })}
  </section>;
}
