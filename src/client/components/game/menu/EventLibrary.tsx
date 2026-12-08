import { useWaysideInnAudio } from '../../../lib/mapAudio';
// --- DEV EVENTS TAB ---
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { hellGiftOffers, legendaryGiftTollOf, pickHellHost, type HellArtifactId } from '../../../../shared/game/hellArtifacts';
import { HellGiftScene } from '../HellGiftScene';
import ruins from '../../../assets/terrain/ancient-ruins.webp';
import forge from '../../../assets/terrain/blacksmith-interior.webp';
import shrine from '../../../assets/terrain/monastery.webp';
import crypt from '../../../assets/terrain/dungeon.webp';
import grave from '../../../assets/terrain/birch-grove.webp';
import bridge from '../../../assets/terrain/river-bridge.webp';
import forest from '../../../assets/terrain/elven-forest.webp';
import highlands from '../../../assets/terrain/mountain-pass.webp';
import roadside from '../../../assets/terrain/wayside-road.webp';
import { BENNY_GREETING, BENNY_WELL_GREETING, BENNY_WELL_ROOM, BENNY_WELL_TAKE, BENNY_LEAVE_DETAIL, HOLLOW_WATCH_GREETING, ROADSIDE_SIN_EVENT_PREFIX } from '../../../../shared/game/eventLibrary';
import { TabBar } from '../../ui/TabBar';
import { eventCountRows } from '../../../../shared/game/eventCountTargets';
import { CAMPAIGN_REGION_NAMES } from '../../../../shared/game/regionBalance';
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
import eventHollowWatch from '../../../assets/terrain/event-plates/hollow-watch.webp';
import { useExplorationFade } from '../useExplorationFade';
import { EventGainOverlay, type EventGain } from '../EventGainOverlay';
import { SHRINE_DAMAGE_BONUS } from '../../../../shared/game/shrineBlessing';
import { MysteryChest, MysteryReveal } from './MysteryReveal';
import { shopOffers, quoteShopPurchase } from '../../../../shared/game/ringShop';
import type { ShopReward } from '../../../../shared/types/api';
import { BlacksmithEventPreview } from './BlacksmithEventPreview';
import { EventRuleText } from '../EventRuleText';
import { EncounterChoice, EncounterDialogue, EncounterImage, EncounterScene } from '../EncounterScene';
import hellFallArt from '../../../assets/terrain/event-plates/fall-back-to-hell.webp';
import { FallToHellPreview } from './FallToHellPreview';
import { BENNY_FROSTBOUND_LEAVE_RESULT, BENNY_FROSTBOUND_TAKE_RESULT, BENNY_WELL_RESULT, InnIllustration, RoomEncounter } from '../VillageInterior';
import { playAcquisitionSound } from '../../../lib/acquisitionAudio';
import { CampfireIllustration } from '../CampfireIllustration';
import { SectionHeading } from '../SectionHeading';
import { SinRoomArt } from '../SinRoomArt';
import { SinShop, sinMerchant } from '../SinShop';
import { currentStoryStockPrices, isWorldStockMerchant, rollRoamingSlothStock, rollSinCurioStock } from '../../../../shared/game/sinCurios';
import { hashSeed } from '../../../../shared/game/rng';
import { HELL_HOSTS, sinFromRoomArt } from '../../../content/sinScenes';
import { SinShopLivePreview } from './SinShopLivePreview';
import { useSinOpeningAmbience } from '../../../lib/sinOpeningAmbience';
import { LIVE_DEV_EVENTS, UNRELEASED_DEV_EVENTS, EVENT_TYPE_COPY, isEventDraft, type DevEvent } from './devEvents';
import { CORRUPTED_EVENTS, devEventSectionOf, groupDevEventsBySection } from './devEventSections';
import { DEV_EVENT_RARITY_ORDER, orderDevEventsByRarity } from './devEventOrder';
import { EventDemoThumb, EventMiniGame, type EventDemo } from './EventMiniGame';
import { EventIcon } from './EventIcon';
import { WishingWellDemo, DireCoinflipDemo } from './FortuneEventDemos';
import { AncientForgeDemo, HellHoleDemo, CaskwrightDemo } from './CardEventDemos';
import { MysteriousKeyDemo, HexVaultKeyDemo } from './KeyEventDemos';
import { LittleMatchGirlDemo, LustElixirChainDemo } from './ChainedEventDemos';
import { ShinigamiPreview } from '../ShinigamiEncounter';
import { MindStonePreview } from '../MindStoneEncounter';
import { StoryCurioPreview } from '../StoryCurioEncounter';
import { storyCurioFor } from '../../../../shared/game/storyCurios';
import { SHINIGAMI_ID } from '../../../../shared/game/shinigami';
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
import { GrumblesGamblePreview } from './GreedGamingHallPreview';
import { CardOfferingPreview } from './CardOfferingPreview';
import lustLair from '../../../assets/npcs/sin-lair-lust.webp';
import { EVENT_RARITY_ODDS, rollEventRarity, type EventRarityRoll } from './eventRarityRoll';
import { draftEventIllustration, eventIllustration } from './eventIllustrations';
import { CAPACITY_QUESTS, capacityOfferChance, capacityQuestObjective } from '../../../../shared/game/capacityQuests';
import { eventCharacterDialogue } from './eventCharacterDialogue';
import { starterDeck } from '../../../../shared/game/starters';
import { BASE_STASH_CAPACITY } from '../../../../shared/game/capacityUpgrades';
import { CAMPFIRE_HEAL_PERCENT, INN_HEAL_PERCENT, INN_RESTED_FLAVOR, REST_AMBUSH_PERCENT } from '../../../../shared/game/restSites';
import { RestStashDialog } from '../RestStashDialog';
import { RestSiteChoiceIcon } from '../RestSiteChoiceIcon';
import { villainChoiceOutcome } from './eventReviewDrafts';
import './eventLibrary.css';
import { LegendaryText } from '../../ui/LegendaryText';

const ROLL_REGIONS = [...new Set(UNRELEASED_DEV_EVENTS.flatMap(event =>
  isEventDraft(event.id) && event.type === 'Region' && event.location ? [event.location] : []))];

function EventRarityPreview({ onOpen }: { onOpen: (event: DevEvent) => void }) {
  const [region, setRegion] = useState(ROLL_REGIONS[0] ?? '');
  const [result, setResult] = useState<EventRarityRoll>();
  const roll = () => {
    const pool = UNRELEASED_DEV_EVENTS.filter(event => isEventDraft(event.id) &&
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
  altar: eventAltar, pandora: eventIllustration('pandora-box') ?? eventPandora, 'vault-cache': eventCache,
  'greed-bargain': eventDoorIntoGold, reliquary: eventReliquary, 'pilgrim-hearth': eventPilgrimHearth,
  'druid-seed': eventDruidSeed, 'star-fragment': eventStarFragment,
  'frostbound-benny': eventBenny, 'benny-in-the-well': eventIllustration('benny-in-the-well') ?? eventBenny, 'hollow-watch': eventHollowWatch, 'fall-back-to-hell': hellFallArt,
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
  ...Object.entries(PROTOTYPES).filter(([id]) => id !== 'fall-back-to-hell' && id !== 'wishing-well')
    .map(([id, event]) => ({ id: id as PrototypeId, title: event.title })),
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
  const quest = CAPACITY_QUESTS.find(entry => 'quest-' + entry.item.id === event.id);
  if (quest) return eventIllustration(quest.host.art);
  if (event.id.startsWith('regional-draft-') && event.character) {
    const stem = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return eventIllustration(stem + '-cast') ?? draftEventIllustration(event.id);
  }
  if (event.id === SHINIGAMI_ID) return eventIllustration(event.art) ?? ruins;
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
  // Keep catalogue tiles natively lazy: ProgressiveImg starts its own full-image request.
  return tile ? <img src={src} alt="" loading="lazy" decoding="async"/> : <EncounterImage src={src}/>;
}

/** Preview choices explain their outcomes without changing a game, unlock, or save. */
function previewShopStock(merchant: NonNullable<ReturnType<typeof sinMerchant>>) {
  if (merchant === 'sloth') return currentStoryStockPrices(rollRoamingSlothStock(400, hashSeed('dev-roadside-sloth')), true);
  let stock = rollSinCurioStock(merchant, 400, hashSeed('dev-shop-preview:' + merchant), true, true, [], merchant === 'lust' ? { statusAmulets: true } : undefined);
  if (!isWorldStockMerchant(merchant)) return currentStoryStockPrices(stock, true);
  for (let attempt = 0; attempt < 80; attempt++) {
    const candidate = rollSinCurioStock(merchant, 400, hashSeed('dev-rare-stock:' + merchant + ':' + attempt), true, true, [], {});
    if (candidate.some(offer => offer.kind === 'world')) {
      stock = candidate;
      break;
    }
  }
  return currentStoryStockPrices(stock, true);
}

/** A deterministic sample that uses the same host roll and offer rules as a live run. */
function hellPreviewSeed(host: (typeof HELL_HOSTS)[number]['id']): string {
  for (let sample = 0; ; sample++) {
    const seed = 'dev-hell-gifts:' + sample;
    if (pickHellHost(seed) === host) return seed;
  }
}

function EventPreview({ event, onClose, review }: { event: DevEvent; onClose: () => void; review: ReactNode }) {
  const inn = event.id === 'village-0';
  const [hasMindStoneRing, setHasMindStoneRing] = useState(true);
  useWaysideInnAudio(inn);
  const explorationFade = useExplorationFade();
  const [pandoraReward, setPandoraReward] = useState<ShopReward>();
  const [exploration, setExploration] = useState<'event' | 'ambush'>();
  const [result, setResult] = useState<string>();
  const [cacheChoice, setCacheChoice] = useState<boolean>();
  const [gainPop, setGainPop] = useState<EventGain & { number: number }>();
  const [stashOpen, setStashOpen] = useState(false);
  const [innRested, setInnRested] = useState(false);
  const [drinkQuest, setDrinkQuest] = useState<(typeof CAPACITY_QUESTS)[number]>();
  const [drinkFlavor, setDrinkFlavor] = useState<string>();
  const apple = event.id === 'regional-draft-the-apple-tree';
  const [hostIndex, setHostIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  const roadsideSin = event.id.startsWith(ROADSIDE_SIN_EVENT_PREFIX) ? sinFromRoomArt(event.art) : undefined;
  const merchant = sinMerchant(sinFromRoomArt(event.art));
  const previewStock = merchant ? previewShopStock(merchant) : undefined;
  const host = event.id === 'hell-artifacts' ? HELL_HOSTS[hostIndex] : undefined;
  const previewSeed = host ? hellPreviewSeed(host.id) : '';
  const [selectedGift, setSelectedGift] = useState<HellArtifactId>();
  useSinOpeningAmbience(host?.id);
  const choices = drinkQuest ? [{ label: 'Accept quest', detail: capacityQuestObjective(drinkQuest.item) }, { label: 'Not now', detail: 'Stay by the hearth a while longer.' }] : event.choices;
  const wellBenny = event.id === 'benny-in-the-well';
  const frostboundBenny = event.id === 'frostbound-benny';
  const bennyEvent = wellBenny || frostboundBenny;
  const bennyPrize = wellBenny && result === BENNY_WELL_RESULT ? BENNY_WELL_ROOM.fixedCard : undefined;
  const dialogue = bennyEvent ? result ?? (wellBenny ? BENNY_WELL_GREETING : BENNY_GREETING) : event.id === 'hollow-watch' ? HOLLOW_WATCH_GREETING
    : eventCharacterDialogue(event) ?? (event.id.startsWith('quest-') ? event.description : undefined);
  return <dialog ref={dialog} className="dev-event-preview" data-event-art={event.art}
    data-event-plate={(plateForEvent(event)) ? 'left-subject' : undefined}
    aria-label={event.title + ' event preview'}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar">
      <button type="button" onClick={onClose} autoFocus>Back to events</button>
      {review}
      {event.id === 'mind-stone' && <label className="dev-preview-approve"><input type="checkbox" checked={hasMindStoneRing} onChange={event => setHasMindStoneRing(event.currentTarget.checked)}/> Iron Ring kept</label>}
      <span>Dev preview · No run changes{previewStock?.some(offer => offer.kind === 'world') && ' · Sample rare stock'}</span>
      {host && <label className="dev-event-host">Preview host
        <select value={hostIndex} onChange={change => {
          setHostIndex(Number(change.currentTarget.value));
          setSelectedGift(undefined);
          setResult(undefined);
        }}>
          {HELL_HOSTS.map((entry, index) => <option key={entry.id} value={index}>{entry.name}</option>)}
        </select>
      </label>}
    </div>
    {event.id === 'mind-stone' ? <MindStonePreview key={String(hasMindStoneRing)} hasIronRing={hasMindStoneRing} onContinue={onClose}/> : event.id === 'vault-cache' ? <RoomEncounter mainPathCache sceneArt={eventIllustration('vault-cache') ?? eventCache}
      event={{ title: event.title, detail: event.description, reward: 'horde', ...(cacheChoice !== undefined && { result: cacheChoice ? 'Found: Ruin' : 'Left behind.' }) }}
      card={cacheChoice ? 'ruin' : undefined} onChoice={cacheChoice === undefined ? setCacheChoice : undefined} onContinue={onClose}/>
      : roadsideSin ? <SinShopLivePreview sin={roadsideSin} onClose={onClose}/>
      : event.id === SHINIGAMI_ID ? <ShinigamiPreview onClose={onClose}/> : storyCurioFor(event.id) ? <StoryCurioPreview id={event.id} onClose={onClose}/> : exploration ? <EncounterScene title={exploration === 'ambush' ? 'Ambush' : 'A Mark in the Stone'} kicker=""
      art={<EncounterImage src={exploration === 'ambush' ? forest : ruins}/>} description={exploration === 'ambush'
        ? 'The branches go still. A blade catches the firelight.' : 'A weathered road marker bears a fresh carving.'}>
      <EncounterChoice label="Back to camp" detail="Follow the firelight back." disabled={explorationFade.busy} onClick={() => setExploration(undefined)}/>
    </EncounterScene> : host ? <HellGiftScene key={host.id} host={host} sceneSeed={previewSeed}
      offers={hellGiftOffers(previewSeed, [], [], true, true, true, true, true, true, true, true, true, true)}
      themed standalone legendaryTollOf={id => legendaryGiftTollOf(id, previewSeed)} selected={selectedGift} onSelect={setSelectedGift}
      onAccept={() => onClose()} /> : merchant && previewStock ? <SinShop merchant={merchant} title={event.title}
      preview roaming={merchant === 'sloth'} art={<SinRoomArt sin={merchant} roaming={merchant === 'sloth'}/>}
      offers={previewStock} {...(dialogue && { greeting: dialogue })}/> : <EncounterScene title={drinkQuest?.title ?? event.title} kicker={drinkQuest?.host.name ?? (event.id === 'village-0' || event.id === 'campfire' ? '' : event.rarity)} plainHeading={event.id === 'campfire'}
      {...(!drinkQuest && (event.id === 'village-0' || event.id === 'campfire') && { choiceLayout: 'stack' as const })}
      centerChoices={wellBenny || event.id === 'frostbound-benny'}
      art={<EventArt event={event}/>} offerCard={bennyPrize ?? (wellBenny || event.id === 'frostbound-benny' || event.id === 'hollow-watch' ? undefined : event.curio?.room.fixedCard)} description={innRested ? <p>{INN_RESTED_FLAVOR}</p> : drinkQuest ? <EncounterDialogue text={drinkQuest.lines}/> : dialogue ? <EncounterDialogue text={dialogue}/> : <p>{drinkFlavor ?? event.description}</p>}
      narration={!bennyEvent && result && <EventRuleText text={result}/> }>
      {gainPop && <EventGainOverlay key={gainPop.number} kind={gainPop.kind} amount={gainPop.amount}/>}
      {innRested || bennyPrize ? <EncounterChoice label="Leave" detail={bennyPrize ? "Leave the well behind." : "Leave the hearth behind."} onClick={onClose} autoFocus/> : choices.map((choice, index) => <EncounterChoice key={choice.label} label={choice.label}
          actionCue={wellBenny && index === 0 ? 'bucket' : (event.id === 'village-0' || event.id === 'campfire') && !drinkQuest
            ? choice.label === 'Explore' ? (event.id === 'campfire' ? 'campExplore' : 'explore') : choice.label === 'Drink' ? 'drink' : choice.label === 'Manage stash' ? 'stash' : undefined : undefined} detail={choice.detail} disabled={explorationFade.busy}
        icon={event.id === 'pandora' && index === 0 ? <MysteryChest/> : event.id === 'village-1' ? <SmithChoiceIcon kind={index === 0 ? 'cards' : index === 1 ? 'box' : 'door'}/>
          : (event.id === 'village-0' || event.id === 'campfire') && !drinkQuest && choice.label !== 'Drink'
            ? <RestSiteChoiceIcon choice={choice.label === 'Rest' ? 'rest' : choice.label === 'Explore' ? 'explore' : 'stash'}/> : undefined}
        onClick={() => {
          if (drinkQuest) {
            setDrinkFlavor(choice.label === 'Accept quest' ? 'Quest accepted.' : 'The stranger leaves without another word.');
            setDrinkQuest(undefined);
            return;
          }
          if (event.id === 'pandora' && index === 0) {
            const sampleDay = '2026-01-01';
            const box = shopOffers(sampleDay, false, true).find(offer => offer.slot === 'box');
            if (!box) return;
            const draw = quoteShopPurchase(150, { items: {}, boxes: {} }, box, sampleDay, String(Math.random()), true);
            if (draw.status === 'buy' && 'reward' in draw) setPandoraReward(draw.reward);
            return;
          }
          if (event.id === 'pandora' && index === 1) { onClose(); return; }
          if (wellBenny) {
            if (index !== 0) { onClose(); return; }
            setResult(BENNY_WELL_RESULT);
            playAcquisitionSound();
            return;
          }
          if (frostboundBenny) {
            setResult(index === 0 ? BENNY_FROSTBOUND_TAKE_RESULT : BENNY_FROSTBOUND_LEAVE_RESULT);
            return;
          }
          if (event.id === 'hollow-watch') {
            setResult(index === 0 ? 'The rune wakes. Stone grinds against ice.' : 'The bell falls quiet behind you.');
            return;
          }
          if (inn && choice.label === 'Drink') {
            setResult(undefined);
            if (Math.random() * 100 < capacityOfferChance('drink', 0)) {
              setDrinkQuest(CAPACITY_QUESTS[0]);
              setDrinkFlavor(undefined);
            } else setDrinkFlavor('The room goes quiet when the last mug is set down.');
            return;
          }
          if (choice.label === 'Explore' && (event.id === 'campfire' || event.id === 'village-0')) {
            explorationFade.play(() => {
              setResult(undefined);
              setDrinkFlavor(undefined);
              setExploration(Math.random() * 100 < REST_AMBUSH_PERCENT ? 'ambush' : 'event');
            });
            return;
          }
          if (choice.label === 'Rest' && (event.id === 'campfire' || event.id === 'village-0')) {
            if (event.id === 'village-0') setInnRested(true);
            setResult(undefined);
            setGainPop(previous => ({ number: (previous?.number ?? 0) + 1, kind: 'heal', amount: event.id === 'campfire' ? CAMPFIRE_HEAL_PERCENT : INN_HEAL_PERCENT }));
            return;
          }
          if (choice.label === 'Manage stash' && (event.id === 'campfire' || event.id === 'village-0')) {
            setStashOpen(true);
            return;
          }
          if (choice.label === 'Take the blessing') {
            setGainPop(previous => ({ number: (previous?.number ?? 0) + 1, kind: 'damage', amount: SHRINE_DAMAGE_BONUS }));
            setResult('The flame leans toward you. Its heat follows your hand.');
            return;
          }
          if (!apple) { setResult(villainChoiceOutcome(event.id, index) ?? choice.detail); return; }
          if (index === 2) { onClose(); return; }
          setResult(index === 1 ? 'The apple leaves a little warmth in your pocket.' : undefined);
          setGainPop(previous => index === 0 ? { number: (previous?.number ?? 0) + 1, kind: 'heal', amount: 5 } : undefined);
        }}/>)}
    </EncounterScene>}
    {explorationFade.curtain}
    {pandoraReward && <MysteryReveal reward={pandoraReward} onClose={onClose} preview/>}
    {stashOpen && <RestStashDialog deck={starterDeck('Warrior')} capacity={BASE_STASH_CAPACITY} endsVisit
      onCancel={() => setStashOpen(false)} onConfirm={() => {
        setStashOpen(false);
        onClose();
      }}/>}
  </dialog>;
}

/** Isolate a free demo in the same full-screen dialog as other event previews. */
function DemoPreview({ kind, onClose, review }: { kind: DemoId; onClose: () => void; review: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const Prototype = prototypeFor(kind)?.Component;
  const name = prototypeFor(kind)?.title ?? DEMOS.find(entry => entry.id === kind)?.title;
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="dev-event-preview" aria-label={name + ' demo'}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar"><button type="button" onClick={onClose} autoFocus>Back to events</button>{review}{Prototype && <span>Sample run only · No saved changes</span>}</div>
    {Prototype ? <Prototype onClose={onClose}/> : <>
      <ProgressiveImg className="event-prototype-plate" src={kind === 'card-altar' ? eventAltar
        : kind === 'coin' ? eventIllustration('dire-coinflip') ?? eventDoorIntoGold
        : eventIllustration('greeds-gaming-hall') ?? eventDoorIntoGold} alt="" />
      <EventMiniGame kind={kind as EventDemo}/>
    </>}
  </dialog>;
}

const EVENT_STATUS_TABS = ['live', 'not-live'] as const;
const EVENT_STATUS_LABELS = { live: 'Live', 'not-live': 'Not Live' };
type EventStatusTab = typeof EVENT_STATUS_TABS[number];

/** List the different regional presentations without adding a second roll or reward. */
function bennyPreviewVariants(event: DevEvent): DevEvent[] {
  if (event.id !== 'frostbound-benny' || !event.curio) return [event];
  const { alternateRegion, ...curio } = event.curio;
  if (!alternateRegion) return [event];
  return [
    { ...event, location: curio.region ?? 'Glacier March', curio },
    { ...event, id: 'benny-in-the-well', art: 'benny-in-the-well', title: BENNY_WELL_ROOM.title,
      description: BENNY_WELL_ROOM.detail, location: alternateRegion,
      choices: [BENNY_WELL_TAKE, { label: 'Leave', detail: BENNY_LEAVE_DETAIL }],
      curio: { ...curio, room: BENNY_WELL_ROOM, region: alternateRegion } },
  ];
}

/** Collect the illustrated event cards under their actual campaign region. */
function regionalEventGroups(events: readonly DevEvent[]) {
  const locations = (event: DevEvent) => event.curio?.region
    ? [event.curio.region, event.curio.alternateRegion] : [event.location];
  const remaining = events.filter(event => !CAMPAIGN_REGION_NAMES.some(region => locations(event).includes(region)));
  return [
    ...CAMPAIGN_REGION_NAMES.map(region => ({ region, events: events.filter(event => locations(event).includes(region)) })),
    { region: 'Other regions', events: remaining },
  ].filter(group => group.events.length);
}

/** Illustrated event tile (art, rarity, title, region), shared by the catalog and the Mile Marker draft. */
export function EventTile({ event, reviewTag = false }: { event: DevEvent; reviewTag?: boolean }) {
  return <>
    <span className="dev-event-thumb" aria-hidden="true"><EventArt event={event} tile/>
      <EventIcon eventId={event.id}/>
    </span>
    <span className="dev-event-card-copy"><span className="dev-event-rarity" data-tier={event.rarity}><LegendaryText text={event.rarity} />{reviewTag && isEventDraft(event.id) && ' · Draft'}</span>
      <strong>{event.title}</strong>
      {event.location && <small>{event.location}</small>}
    </span>
  </>;
}

/** Show the same event tiles within each group and retain the full-screen preview. */
function EventCards({ events, onOpen }: { events: readonly DevEvent[]; onOpen: (event: DevEvent) => void }) {
  return <ul>{events.map(event => <li key={event.id}>
    <button type="button" aria-label={'Preview ' + event.title} onClick={() => onOpen(event)}>
      <EventTile event={event} reviewTag/>
    </button>
  </li>)}</ul>;
}

const APPROVED_EVENTS_KEY = 'villain-run:dev-event-approvals:v1';
type PreviewEntry = { event: DevEvent } | { demo: DemoId };
const previewKey = (entry: PreviewEntry) => 'event' in entry ? 'event:' + entry.event.id : 'demo:' + entry.demo;

function restoreApprovals(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(APPROVED_EVENTS_KEY) ?? '[]');
    if (Array.isArray(value)) return new Set(value.filter((key): key is string => typeof key === 'string'));
  } catch { /* Keep previews usable without browser storage. */ }
  return new Set();
}

function orderedPreviewEntries(rows: readonly DevEvent[], demos: readonly { id: DemoId }[]): PreviewEntry[] {
  const events = groupDevEventsBySection(rows).flatMap(({ type, group }) =>
    type === 'Region' ? regionalEventGroups(group).flatMap(region => region.events) : group);
  const entries: PreviewEntry[] = [...demos.map(({ id }) => ({ demo: id })), ...events.map(event => ({ event }))];
  return [...new Map(entries.map(entry => [previewKey(entry), entry])).values()];
}

const eventCountTargets = eventCountRows(LIVE_DEV_EVENTS, UNRELEASED_DEV_EVENTS);

function EventCounts({ scope }: { scope: string }) {
  const row = eventCountTargets.find(entry => entry.scope === scope);
  if (!row) return null;
  return <span className="dev-event-inline-counts" aria-label="Live events by rarity">
    {row.tiers.map(({ rarity, target, live, draft }) => {
      const label = rarity + ': ' + live + ' of ' + target + ' live' + (draft ? ', ' + draft + ' draft' + (draft === 1 ? '' : 's') : '');
      return <span className="dev-event-rarity" key={rarity} data-tier={rarity} title={label} role="img" aria-label={label}>
        <span aria-hidden="true">▲ {live}/{target}</span>
      </span>;
    })}
  </span>;
}


/** Browse and record review decisions without changing gameplay or publishing events. */
export function EventLibrary() {
  const [active, setActive] = useState<DevEvent>();
  const [demo, setDemo] = useState<DemoId>();
  const [status, setStatus] = useState<EventStatusTab>('live');
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState('All');
  const [approved, setApproved] = useState(restoreApprovals);
  const [resetCount, setResetCount] = useState(0);
  const list = useRef<HTMLElement>(null);
  const needle = query.trim().toLowerCase();
  useLayoutEffect(() => {
    // A new filter starts at the top; opening or closing a preview is not a filter change.
    const scrollPanel = list.current?.closest<HTMLElement>('[role="tabpanel"]');
    if (scrollPanel) scrollPanel.scrollTop = 0;
  }, [status, tier, needle]);
  const notLive = status === 'not-live';
  const catalog = orderDevEventsByRarity((notLive ? UNRELEASED_DEV_EVENTS : LIVE_DEV_EVENTS).flatMap(bennyPreviewVariants));
  const rows = catalog.filter(event => (tier === 'All' || event.rarity === tier)
    && [event.title,event.character,event.location,event.type,devEventSectionOf(event)].some(value => value?.toLowerCase().includes(needle)));
  const demos = notLive && tier === 'All' ? DEMOS.filter(entry => entry.title.toLowerCase().includes(needle)) : [];
  const current: PreviewEntry | undefined = demo ? { demo } : active ? { event: active } : undefined;
  const renderPreview = () => {
    if (!current) return null;
    const matching = orderedPreviewEntries(rows, demos);
    const full = orderedPreviewEntries(catalog, notLive ? DEMOS : []);
    const key = previewKey(current);
    const queue = matching.length > 1 && matching.some(entry => previewKey(entry) === key) ? matching : full;
    const index = queue.findIndex(entry => previewKey(entry) === key);
    const next = queue[index + 1];
    const onClose = () => { setActive(undefined); setDemo(undefined); };
    const onNext = () => {
      if (!next) return;
      setActive('event' in next ? next.event : undefined);
      setDemo('demo' in next ? next.demo : undefined);
    };
    const review = <div className="dev-preview-review-actions">
      <label className="dev-preview-approve">
        <input type="checkbox" checked={approved.has(key)} onChange={change => {
          const updated = new Set(approved);
          if (change.currentTarget.checked) updated.add(key); else updated.delete(key);
          setApproved(updated);
          try { localStorage.setItem(APPROVED_EVENTS_KEY, JSON.stringify([...updated])); }
          catch { /* The current session can still be reviewed. */ }
        }}/> Approve
      </label>
      <button type="button" aria-label="Reset event" title="Reset event" onClick={() => setResetCount(count => count + 1)}>Reset</button>
      <button type="button" disabled={!next} onClick={onNext}>Next event <span aria-hidden="true">›</span></button>
    </div>;
    const instanceKey = key + ':' + resetCount;
    const props = { onClose, review };
    if ('demo' in current) return <DemoPreview key={instanceKey} {...props} kind={current.demo}/>;
    const event = current.event;
    if (event.id === 'global-draft-greeds-gaming-hall') return <GrumblesGamblePreview key={instanceKey} {...props}/>;
    if (event.id === 'fall-back-to-hell' || event.id === 'wishing-well') return <DemoPreview key={instanceKey} {...props} kind={event.id}/>;
    if (event.id === 'village-1') return <BlacksmithEventPreview key={instanceKey} {...props}/>;
    if (event.id === 'sin-wrath') return <WrathQuestPreview key={instanceKey} {...props}/>;
    return <EventPreview key={instanceKey} {...props} event={event}/>;
  };
  // Native modal previews make the list inert without removing it from layout or losing its scroll.
  return <><section ref={list} className="dev-event-library" aria-label="Event library">
    <header>
      <h2>Event library</h2>
      <TabBar className="dev-event-status-tabs" ids={EVENT_STATUS_TABS} labels={EVENT_STATUS_LABELS} tab={status} onTab={setStatus}/>
      <div className="dev-event-filters">
        <label>Search events<input value={query} onChange={event => setQuery(event.currentTarget.value)} placeholder="Title, character, or location"/></label>
        <label>Rarity<select value={tier} onChange={event => setTier(event.currentTarget.value)}>
          {['All', ...DEV_EVENT_RARITY_ORDER].map(value => <option key={value}>{value}</option>)}
        </select></label>
      </div>
    </header>
    {notLive && <EventRarityPreview onOpen={setActive}/>}
    {demos.length > 0 && <section className="dev-event-group" aria-label="Playable demos">
      <SectionHeading>Playable demos</SectionHeading>
      <ul>{demos.map(entry => <li key={entry.id}>
        <button type="button" aria-label={'Play ' + entry.title} onClick={() => setDemo(entry.id)}>
          <span className="dev-event-thumb">{prototypeFor(entry.id) ? <img src={prototypeFor(entry.id)!.art} alt="" loading="lazy" decoding="async"/> : <EventDemoThumb kind={entry.id as EventDemo}/>}</span>
          <span className="dev-event-card-copy"><span className="dev-event-rarity">{prototypeFor(entry.id) ? 'Prototype' : 'Free demo'}</span><strong>{entry.title}</strong></span>
        </button>
      </li>)}</ul>
    </section>}
    {rows.length === 0 && demos.length === 0 && <p>No events match those filters.</p>}
    {groupDevEventsBySection(rows).map(({ type, group }) => {
      const corrupted = type === CORRUPTED_EVENTS;
      return <section key={type} className="dev-event-group" aria-label={corrupted ? type : type + ' events'}>
        {type === 'Global' ? <div className="dev-event-count-heading"><SectionHeading>Global</SectionHeading><EventCounts scope="Global"/></div>
          : <SectionHeading>{type} ({group.length})</SectionHeading>}
        <p>{type === CORRUPTED_EVENTS ? 'Fiery Corruption discoveries and their triggered encounters.' : EVENT_TYPE_COPY[type]}</p>
        {type === 'Region' ? regionalEventGroups(group).map(({ region, events }) => (
          <section className="dev-event-region" key={region} aria-label={region + ' events'}>
            <div className="dev-event-count-heading"><h4>{region}</h4><EventCounts scope={region}/></div>
            <EventCards events={events} onOpen={setActive}/>
          </section>
        )) : <EventCards events={group} onOpen={setActive}/>}
      </section>;
    })}
  </section>{renderPreview()}</>;
}
