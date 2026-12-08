// --- SHARED EVENT CATALOG ---
import { STORY_CURIOS, STORY_CURIO_LEAVE_DETAIL, storyCurioChoiceDetail, storyCurioChoices, storyCurioHasMaxHpCost } from './storyCurios.ts';
import { CARD_COPY_CURIOS_CONQUEST_VERSION, CURIO_LUCK_CONQUEST_VERSION, CURIO_MAX_HP_COST_CONQUEST_VERSION, FIERY_CORRUPTION_CONQUEST_VERSION, GLACIER_MATCH_GIRL_CONQUEST_VERSION, STORY_CURIOS_CONQUEST_VERSION } from './conquestAreas.ts';
import { PALE_DEALERS_WHEEL_ID } from './storyCurioLuck.ts';
import { MATCH_GIRL_ID, MATCH_GIRL_TITLE, MATCH_GIRL_CLUES } from './matchGirl.ts';
import { SHINIGAMI_ID, SHINIGAMI_TITLE, SHINIGAMI_RARITY, SHINIGAMI_LEAVE, SHINIGAMI_FLAVOR, SHINIGAMI_STEAL, SHINIGAMI_HAND_APPLE, SHINIGAMI_APPLE_FLAVOR, SHINIGAMI_STEAL_FLAVOR } from './shinigami.ts';
import { CURIO_COOLDOWN_CONQUEST_VERSION, BLACK_NOTE_CONQUEST_VERSION, MATCH_GIRL_CONQUEST_VERSION, ELEMENTAL_HIT_CONQUEST_VERSION, HOLLOW_WATCH_CONQUEST_VERSION, ROOM_EVENTS, VILLAGE_EVENTS, type RoomEvent } from './conquestAreas.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { BLACKSMITH_BOX_NAME, SIN_CURIO_SCENES } from './sinCurios.ts';
import { HELL_ARTIFACTS } from './hellArtifacts.ts';
import { SIN_CURIO_NAMES } from './sinCurios.ts';
import { areaTerrain, type AreaTerrain } from './areaMap.ts';
import { nextFloat, pickOne, type RngState } from './rng.ts';
import { risingRarityOdds, rollRatedEvent, type EventRarity, type RarityMisses } from './eventRarity.ts';
import { MILE_MARKER_EVENT_CHOICES } from './mapVisits.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { storyCurioChainPermitsSite } from './storyCurioChains.ts';
import { CAMPFIRE_EXPLORE_FLAVOR, CAMPFIRE_FLAVOR, CAMPFIRE_HEAL_PERCENT, INN_HEAL_PERCENT, INN_OPTION_DETAILS, INN_ARRIVAL_FLAVOR } from './restSites.ts';
import type { AreaSite, ConquestVersion } from './conquestAreas.ts';

export const EVENT_TYPES = ['Area', 'Region', 'Global', 'Triggered', 'Quest Events'] as const;
export const EVENT_RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
type EventType = typeof EVENT_TYPES[number];

type EventChoice = { label: string; detail: string };
export type DevEvent = {
  id: string; title: string; type: EventType; rarity: EventRarity; description: string;
  choices: readonly EventChoice[]; art: 'shrine' | 'ruins' | 'cache' | 'forge' | 'vault' | 'grave' | 'pandora' | string;
  character?: string; trigger?: string; location?: string;
  curio?: { room: RoomEvent; terrain?: AreaTerrain; firstRegionIndex?: number; lastRegionIndex?: number; minimumRegionBossWins?: number; siteName?: string; siteMap?: string; requiresPellaReceipt?: true; approach?: { map: string; regionStep: number }; outsideFinale?: true; region?: string; alternateRegion?: string; once?: true; source?: 'curio'; since?: ConquestVersion };
  /** Reserved for later triggered quest events; this catalog does not advance quests. */
  quest?: { name: string; stage: string };
};

export const EVENT_TYPE_COPY: Record<EventType, string> = {
  Area: 'Tied to a specific map or place.',
  Region: 'Can appear within its named region.',
  Global: 'Not tied to a particular area or region.',
  Triggered: 'Appears when a condition is met.',
  'Quest Events': 'One-time quests found at inns and chapels. Completed quests leave the pool.',
};

const next = {label:'Continue',detail:'Return to the route.'};
const leave = {label:'Leave',detail:'Continue without taking anything.'};
const claim = [{label:'Take card',detail:'Break the seal.'}, {label:'Skip',detail:'Leave the seal intact.'}];
const rarityOf = (room: RoomEvent): EventRarity => room.secret ? 'Rare' : room.reward ? 'Uncommon' : 'Common';

/** The room entries read their copy and reward types from the live tables. */
function roomRow(room: RoomEvent, type: EventType, id: string, location?: string, terrain?: AreaTerrain): DevEvent {
  const art = room.title === 'Wayside Inn' ? 'inn' : room.title === 'Blacksmith' ? 'forge' : room.heal ? 'shrine' : room.reward ? 'cache' : 'ruins';
  const result = room.heal ? {label:'Continue',detail:'Take a breath before moving on.'} : next;
  return {id,title:room.title,type,rarity:rarityOf(room),description:room.detail,art,
    choices:room.reward ? claim : [result], ...(location && {location}),
    ...((type === 'Global' || terrain) && {curio: {room, ...(terrain && {terrain})}})};
}

const curioMaps = [
  ["King's Road", 'Roadside', 'road'], ['River Bridge','Bridge','bridge'],
  ['Elven Forest','Woodland','woods'], ['Mountain Pass','Highlands','peak'],
] as const;

const atlasCurios = curioMaps.flatMap(([map,location,terrain]) => {
  const site = {name:map,map,kind:'field' as const,flavour:''};
  return roadsideCurios(site,[{finish:'elite',waves:[],rooms:0,secrets:0}],ELEMENTAL_HIT_CONQUEST_VERSION)
    .flatMap(node => node.destination ? [{...roomRow(node.destination,'Area',location + '-' + node.id,location,terrain),
      art:terrain === 'woods' ? 'forest' : terrain === 'peak' ? 'highlands' : terrain === 'road' ? 'roadside' : 'bridge'}] : []);
});

const sinDetails = {
  greed: 'Offers amulets and Utility cards. Premium stock is available above 1,000 Gold.',
  sloth: 'Offers defensive items and cards.',
  envy: 'Offers ten mixed slots and favors Poison cards. Rare and higher are less frequent than in standard shops.',
  lust: 'Offers Magic cards, Bleed cards, magical gear and a shelf of status amulets.', pride: 'A chance meeting with the Pinnacle of Strength.',
  gluttony: 'A chance meeting with Gluttony.', wrath: 'A chance meeting with Wrath.',
} as const;

const sins: DevEvent[] = SIN_CURIO_SCENES.map(id => {
  const name = SIN_CURIO_NAMES[id];
  const shop = id !== 'wrath';
  return {id:'sin-'+id,title:name,type:'Global',rarity:'Rare',character:name,art:'sin-'+id,
    description:sinDetails[id],choices:shop ? [{label:'Browse stock',detail:'View items and cards offered on this visit.'},leave] : [leave]};
});

/** Roadside shops (v115) carry each Sin's paid services (v116); the admin preview runs them live. */
export const ROADSIDE_SIN_EVENT_PREFIX = 'roadside-sin-';
const roadsideSins: DevEvent[] = SIN_CURIO_SCENES.filter(id => id !== 'wrath').map(id => ({
  id: ROADSIDE_SIN_EVENT_PREFIX + id, title: SIN_CURIO_NAMES[id] + ' (Roadside)', type: 'Global', rarity: 'Rare',
  character: SIN_CURIO_NAMES[id], art: 'sin-' + id, trigger: 'Roadside Curio, 8% +2% per Curio without one.',
  description: sinDetails[id] + ' Met on the road; View services opens this Sin\'s paid services.',
  choices: [{ label: 'Browse stock', detail: 'Buy from the stock or use a service.' }, leave],
}));

export const BENNY_TAKE_DETAIL = 'Take his little hand.';
export const BENNY_LEAVE_DETAIL = 'Keep walking.';
export const BENNY_GREETING = "Benny was cold. Now Benny's only a little cold. Can Benny come?";
export const BENNY_WELL_GREETING = "Benny climbed in. The wall got taller. Can you reach?";
export const BENNY_WELL_TAKE = { label: 'Lower the Bucket', detail: 'Hold it steady while he climbs in.' } as const;
export const BENNY_WELL_ROOM: RoomEvent = {
  title: 'Benny in the Well',
  detail: 'A bucket knocks against old stone. A small blue hand reaches up from below.',
  fixedCard: 'iceBenny',
  scene: 'benny-in-the-well',
};

const bennyRoom: RoomEvent = {
  title: 'Frostbound Benny',
  detail: 'Something taps from beneath the ice. A tiny golem brushes snow from his head and reaches for your hand.',
  fixedCard: 'iceBenny',
  scene: 'frostbound-benny',
};

const hollowWatchRoom: RoomEvent = {
  title: 'The Hollow Watch',
  detail: 'A bell stirs over an abandoned pass. Beneath it, a shape in the glacier lifts its head.',
  fixedCard: 'iceGolem',
  scene: 'hollow-watch',
};

export const HOLLOW_WATCH_REVIVE_LABEL = 'Revive the Golem';
export const HOLLOW_WATCH_TAKE_DETAIL = 'Trace the old rune in the ice.';
export const HOLLOW_WATCH_LEAVE_DETAIL = 'Leave the watch undisturbed.';
export const HOLLOW_WATCH_GREETING = 'The bell has rung. Is there still a gate to keep?';

const fixed: readonly DevEvent[] = [
  { id: SHINIGAMI_ID, title: SHINIGAMI_TITLE, type: 'Global', rarity: SHINIGAMI_RARITY, art: 'shinigamis-apple', character: 'Shinigami',
    description: SHINIGAMI_FLAVOR,
    curio: { room: { title: SHINIGAMI_TITLE, detail: SHINIGAMI_FLAVOR }, once: true, source: 'curio', since: BLACK_NOTE_CONQUEST_VERSION },
    choices: [{ label: SHINIGAMI_HAND_APPLE, detail: SHINIGAMI_APPLE_FLAVOR }, { label: SHINIGAMI_STEAL, detail: SHINIGAMI_STEAL_FLAVOR }, { label: SHINIGAMI_LEAVE, detail: 'Pass without a word.' }] },
  { id: MATCH_GIRL_ID, title: MATCH_GIRL_TITLE, type: 'Region', rarity: 'Legendary', location: 'Glacier March', art: MATCH_GIRL_CLUES[0].art,
    description: MATCH_GIRL_CLUES[0].text,
    curio: { room: { title: MATCH_GIRL_TITLE, detail: MATCH_GIRL_CLUES[0].text, scene: MATCH_GIRL_ID }, region: 'Glacier March', once: true, source: 'curio', since: MATCH_GIRL_CONQUEST_VERSION },
    choices: [{ label: 'Follow the tracks', detail: 'Follow before the snow fills them.' }, { label: 'Stop Following', detail: 'Let the snow cover the trail.' }] },
  { id: 'hollow-watch', title: hollowWatchRoom.title, type: 'Region', rarity: 'Epic', location: 'Glacier March', art: 'hollow-watch',
    description: hollowWatchRoom.detail, character: 'Ice Golem',
    curio: { room: hollowWatchRoom, region: 'Glacier March', once: true, source: 'curio', since: HOLLOW_WATCH_CONQUEST_VERSION },
    choices: [{ label: HOLLOW_WATCH_REVIVE_LABEL, detail: HOLLOW_WATCH_TAKE_DETAIL }, { label: 'Leave', detail: HOLLOW_WATCH_LEAVE_DETAIL }] },
  { id: 'frostbound-benny', title: bennyRoom.title, type: 'Region', rarity: 'Rare', location: 'Gilded Lowlands or Glacier March', art: 'frostbound-benny',
    description: bennyRoom.detail, character: 'Benny', curio: { room: bennyRoom, region: 'Glacier March', alternateRegion: 'Gilded Lowlands', once: true, source: 'curio' },
    choices: [{ label: 'Take Benny', detail: BENNY_TAKE_DETAIL }, { label: 'Leave', detail: BENNY_LEAVE_DETAIL }] },
  {id:'campfire',title:'Campfire',type:'Area',rarity:'Common',art:'campfire',location:'Roadside and boss approaches',
    description:CAMPFIRE_FLAVOR,
    choices:[{label:'Rest',detail:'Heal ' + CAMPFIRE_HEAL_PERCENT + '% of max HP.'},
      {label:'Explore',detail:CAMPFIRE_EXPLORE_FLAVOR},
      {label:'Manage stash',detail:'Set cards aside until the next rest site.'}]},
  {id:'hell-artifacts',title:'Artifacts from Hell',type:'Triggered',rarity:'Common',art:'hell',location:'Hell',
    character:'One of the six Sins',trigger:'Begin a new Story run.',description:'Take one artifact to Earth. This run only.',
    choices:HELL_ARTIFACTS.map(item => ({label:item.name,detail:item.detail}))},
  {id:'altar',title:'Dark Altar',type:'Global',rarity:'Uncommon',art:'ruins',
    description:'Old wax has hardened in the grooves of the altar.',choices:claim},
  {id:'pandora',title:"Pandora's Box",type:'Global',rarity:'Epic',art:'pandora',
    description:'It once held the evils of the world.',
    choices:[{label:'Open the box',detail:'Break the seal and lift the lid.'},leave]},
  {id:'vault-cache',title:'Main-path Card Cache',type:'Region',rarity:'Uncommon',art:'cache',location:'Gilded Lowlands',
    description:'The crate has been wedged where passing eyes wouldn’t find it.',choices:claim},
  {id:'vault',title:'The Gilded Vault',type:'Triggered',rarity:'Legendary',art:'vault',location:'Gilded Lowlands',
    character:'Greed the Gold Glutton',trigger:'Open all three main-path card caches.',
    description:'Beyond a half-open door, torchlight glints off heaps of gold. You hear someone counting.',
    choices:[{label:'Go inside',detail:'Enter the vault.'},{label:'Walk away',detail:'Return to the region without entering.'}]},
  {id:'greed-bargain',title:'A Door into Gold',type:'Triggered',rarity:'Rare',art:'vault',location:'Gilded Lowlands',
    character:'Greed the Gold Glutton',trigger:'Find a room where Greed offers his bargain.',description:'The Sin Lord weighs your card in his hand without turning it over.',
    choices:[{label:'Bring to Hell',detail:'Pay 100 Gold and trust him to keep it safe.'},leave]},
  {id:'reliquary',title:'The Unclaimed Reliquary',type:'Triggered',rarity:'Epic',art:'cache',
    trigger:'An eligible Curio or Inn exploration rolls the Hex Box after the opening stops, if not yet found.',
    description:'An iron box lies under a broken seal. A red hex still burns on the lid.',
    choices:[{label:'Continue',detail:'The seal is cold to the touch.'}]},
  {id:'pilgrim-hearth',title:'Pilgrim Hearth',type:'Triggered',rarity:'Uncommon',art:'inn',location:'Wayside Inn',
    trigger:'Explore an Inn and roll the keepsake while you do not own the amulet.',
    description:'A small amulet hangs beside the hearth.',
    choices:[{label:'Continue',detail:'It’s still warm from the fire.'}]},
  {id:'druid-seed',title:"Druid's Seed",type:'Triggered',rarity:'Rare',art:'shrine',location:'Veiled Wilds',
    trigger:'Explore the clue room before finding the seed.',description:'A living seed lies buried under the floor.',choices:[next]},
  {id:'star-fragment',title:'Star Fragment',type:'Triggered',rarity:'Rare',art:'ruins',location:'Astral Highlands',
    trigger:'Explore a clue room before collecting the third fragment.',description:'A sliver of starlight cuts through the dark.',choices:[next]},
];

/** Keep prior rolls reproducible for saved action logs. Not shown in Dev or used for new visits. */
export const LEGACY_CURIO_EVENTS: readonly DevEvent[] = [
  ...atlasCurios,
  ...ROOM_EVENTS.map((room,i) => roomRow(room,'Global','room-'+i)),
];

export const EVENT_LIBRARY: readonly DevEvent[] = [
  ...VILLAGE_EVENTS.slice(0, 2).map((room,i): DevEvent => {
    if (i === 0) return {...roomRow(room,'Area','village-0','Village'), description:INN_ARRIVAL_FLAVOR,
      choices:[{label:'Rest',detail:'Heal ' + INN_HEAL_PERCENT + '% of max HP.'},
        {label:'Explore',detail:INN_OPTION_DETAILS.explore},
        {label:'Drink',detail:INN_OPTION_DETAILS.drink},
        {label:'Manage stash',detail:INN_OPTION_DETAILS.stash}]};
    if (i === 1) return {...roomRow(room,'Area','village-1','Village'), description:'An Imbue merchant tends the forge.',
      choices:[{label:'Browse Imbues',detail:'See what’s laid out by the anvil.'},
        {label:'Buy ' + BLACKSMITH_BOX_NAME,detail:'Offer a card to the forge.'},leave]};
    return roomRow(room,'Area','village-'+i,'Village');
  }),
  ...fixed,
  ...sins,
  ...roadsideSins,
  ...STORY_CURIOS.map((entry): DevEvent => ({
    id: entry.id, title: entry.title, type: entry.triggered ? 'Triggered' : entry.siteName ? 'Area' : entry.region ? 'Region' : 'Global', rarity: entry.rarity, art: entry.art,
    description: entry.description, ...((entry.siteName || entry.region) && { location: entry.siteName || entry.region }),
    choices: [...storyCurioChoices(entry, entry.since === CURIO_LUCK_CONQUEST_VERSION || entry.id === PALE_DEALERS_WHEEL_ID ? CURIO_LUCK_CONQUEST_VERSION : storyCurioHasMaxHpCost(entry) ? CURIO_MAX_HP_COST_CONQUEST_VERSION : entry.since === FIERY_CORRUPTION_CONQUEST_VERSION || entry.since === CARD_COPY_CURIOS_CONQUEST_VERSION ? entry.since : undefined).map(choice => ({ label: choice.label, detail: storyCurioChoiceDetail(choice, entry.id) })), { label: 'Leave', detail: STORY_CURIO_LEAVE_DETAIL }],
    ...(!entry.triggered && { curio: { room: { title: entry.title, detail: entry.description }, ...(entry.region && { region: entry.region }), ...(entry.siteName && { siteName: entry.siteName }), ...(entry.approach && { approach: entry.approach }), ...(entry.outsideFinale && { outsideFinale: true }),
      ...(entry.lastRegionIndex !== undefined && { lastRegionIndex: entry.lastRegionIndex }),
      ...(entry.firstRegionIndex !== undefined && { firstRegionIndex: entry.firstRegionIndex }),
      ...(entry.minimumRegionBossWins !== undefined && { minimumRegionBossWins: entry.minimumRegionBossWins }),
      ...(entry.siteMap && { siteMap: entry.siteMap }), ...(entry.requiresPellaReceipt && { requiresPellaReceipt: true as const }),
      source: 'curio', once: true, since: entry.since ?? STORY_CURIOS_CONQUEST_VERSION } }),
  })),
];

type CurioContext = { site: AreaSite; hasPellaReceipt?: boolean; stop?: number; regionIndex?: number; regionBossWins?: number; finaleSite?: boolean; regionName?: string; fromRest?: true; weightedRarity?: true; version?: ConquestVersion; excludeMatchGirl?: true;
  /** Rising odds: weighted draws favor rarities that have been missed. */
  rarityMisses?: RarityMisses };
type CurioDraw = { id: string; room: RoomEvent; rarity: EventRarity };



/** Every catalog event this site, region and run history may still roll. */
function eligibleCurios(context: CurioContext, seen: readonly string[], curated: boolean): CurioDraw[] {
  const terrain = areaTerrain(context.site);
  const cooldown = (context.version ?? 0) >= CURIO_COOLDOWN_CONQUEST_VERSION;
  const visited = new Set(seen);
  return (curated ? EVENT_LIBRARY : LEGACY_CURIO_EVENTS).flatMap(entry => {
    const curio = entry.curio;
    const legacyMatchGirl = entry.id === MATCH_GIRL_ID && (context.version ?? 0) < GLACIER_MATCH_GIRL_CONQUEST_VERSION;
    if (!curio || !storyCurioChainPermitsSite(entry.id, context.site, context.stop) || (context.excludeMatchGirl && entry.id === MATCH_GIRL_ID) || (curio.since !== undefined && (context.version ?? 0) < curio.since) || (entry.type === 'Triggered' || entry.type === 'Quest Events') || (curio.terrain && curio.terrain !== terrain)
      || (curio.lastRegionIndex !== undefined && (context.regionIndex ?? Infinity) > curio.lastRegionIndex)
      || (curio.firstRegionIndex !== undefined && (context.regionIndex ?? -1) < curio.firstRegionIndex)
      || (curio.minimumRegionBossWins !== undefined && (context.regionBossWins ?? 0) < curio.minimumRegionBossWins)
      || (curio.siteMap && curio.siteMap !== context.site.map && curio.siteMap !== context.site.name)
      || (curio.requiresPellaReceipt && !context.hasPellaReceipt)
      || (curio.approach
        ? context.site.map !== curio.approach.map || context.site.kind !== 'field' || context.stop === undefined ||
          (context.stop - 1) % STOPS_PER_REGION !== curio.approach.regionStep
        : curio.siteName && curio.siteName !== context.site.name) || (curio.outsideFinale && context.finaleSite)
      || (!legacyMatchGirl && curio.region && curio.region !== context.regionName && curio.alternateRegion !== context.regionName) || ((cooldown || curio.once) && visited.has(entry.id))
      || (curio.source === 'curio' && context.fromRest)) return [];
    const room = entry.id === 'frostbound-benny' && context.regionName === 'Gilded Lowlands'
      ? BENNY_WELL_ROOM
      : curio.room;
    return [{ id: entry.id, room, rarity: entry.rarity }];
  });
}

/** New runs never repeat a rolled event; older versions preserve their saved draw behavior. */
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState): CurioDraw;
// eslint-disable-next-line no-redeclare -- Overload preserves the guaranteed legacy result.
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState, curated: boolean): CurioDraw | undefined;
// eslint-disable-next-line no-redeclare -- Implementation of the overloads above.
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState, curated = false): CurioDraw | undefined {
  const visited = new Set(seen);
  const eligible = eligibleCurios(context, seen, curated);
  if (!eligible.length) return undefined;
  if (context.weightedRarity) {
    const [tierRoll, next] = nextFloat(seed);
    const [eventRoll] = nextFloat(next);
    const odds = context.rarityMisses && risingRarityOdds(context.rarityMisses);
    const selected = rollRatedEvent(eligible, tierRoll, eventRoll, entry => !visited.has(entry.id), odds).event;
    return selected;
  }
  const unseen = eligible.filter(event => !visited.has(event.id));
  return pickOne(seed, unseen.length ? unseen : eligible)[0];
}

/**
 * Mile Marker draft. Each slot rolls its own rarity tier (same odds as a single Curio),
 * then removes its pick from the pool so the player always sees different events.
 * Fewer slots come back only when the pool runs dry.
 */
export function draftCurioEvents(context: CurioContext, seen: readonly string[], seed: RngState, curated: boolean,
  count = MILE_MARKER_EVENT_CHOICES): CurioDraw[] {
  const visited = new Set(seen);
  let pool = eligibleCurios(context, seen, curated);
  let state = seed;
  const picks: CurioDraw[] = [];
  while (picks.length < count && pool.length) {
    const [tierRoll, afterTier] = nextFloat(state);
    const [eventRoll, afterEvent] = nextFloat(afterTier);
    state = afterEvent;
    const odds = context.rarityMisses && risingRarityOdds(context.rarityMisses);
    const selected = rollRatedEvent(pool, tierRoll, eventRoll, entry => !visited.has(entry.id), odds).event;
    if (!selected) break;
    picks.push(selected);
    pool = pool.filter(entry => entry.id !== selected.id);
  }
  return picks;
}

/** Store coverage once, not a growing log of duplicate rolls. */
export function recordCurioEvent(seen: readonly string[], id: string): readonly string[] {
  return seen.includes(id) ? seen : [...seen, id];
}
