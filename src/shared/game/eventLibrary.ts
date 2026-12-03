// --- SHARED EVENT CATALOG ---
import { ELEMENTAL_HIT_CONQUEST_VERSION, ROOM_EVENTS, VILLAGE_EVENTS, type RoomEvent } from './conquestAreas.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { BLACKSMITH_BOX_NAME, SIN_CURIO_SCENES } from './sinCurios.ts';
import { HELL_ARTIFACTS } from './hellArtifacts.ts';
import { SIN_CURIO_NAMES } from './sinCurios.ts';
import { areaTerrain, type AreaTerrain } from './areaMap.ts';
import { nextFloat, pickOne, type RngState } from './rng.ts';
import { rollRatedEvent, type EventRarity } from './eventRarity.ts';
import { BASE_STASH_CAPACITY, CAMPFIRE_HEAL_PERCENT, INN_HEAL_PERCENT } from './restSites.ts';
import type { AreaSite } from './conquestAreas.ts';

export const EVENT_TYPES = ['Area', 'Region', 'Global', 'Triggered', 'Quest Events'] as const;
export const EVENT_RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const;
type EventType = typeof EVENT_TYPES[number];

type EventChoice = { label: string; detail: string };
export type DevEvent = {
  id: string; title: string; type: EventType; rarity: EventRarity; description: string;
  choices: readonly EventChoice[]; art: 'shrine' | 'ruins' | 'cache' | 'forge' | 'vault' | 'grave' | 'pandora' | string;
  character?: string; trigger?: string; location?: string;
  curio?: { room: RoomEvent; terrain?: AreaTerrain; region?: string; alternateRegion?: string; once?: true; source?: 'curio' };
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
const claim = [{label:'Take card',detail:'Add the revealed card to your run deck.'}, {label:'Skip',detail:'Leave it behind.'}];
const rarityOf = (room: RoomEvent): EventRarity => room.secret ? 'Rare' : room.reward ? 'Uncommon' : 'Common';

/** The room entries read their copy and reward types from the live tables. */
function roomRow(room: RoomEvent, type: EventType, id: string, location?: string, terrain?: AreaTerrain): DevEvent {
  const art = room.title === 'Wayside Inn' ? 'inn' : room.title === 'Blacksmith' ? 'forge' : room.heal ? 'shrine' : room.reward ? 'cache' : 'ruins';
  const result = room.heal ? {label:'Continue',detail:'After the encounter restores up to ' + Math.round(room.heal * 100) + '% max HP.'} : next;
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
  lust: 'Offers Magic cards, Bleed cards, and magical gear.', pride: 'A chance meeting with Pride.',
  gluttony: 'A chance meeting with Gluttony.', wrath: 'A chance meeting with Wrath.',
} as const;

const sins: DevEvent[] = SIN_CURIO_SCENES.map(id => {
  const name = SIN_CURIO_NAMES[id];
  const shop = id !== 'wrath';
  return {id:'sin-'+id,title:name,type:'Global',rarity:'Rare',character:name,art:'sin-'+id,
    description:sinDetails[id],choices:shop ? [{label:'Browse stock',detail:'View items and cards offered on this visit.'},leave] : [leave]};
});

const bennyRoom: RoomEvent = {
  title: 'Frostbound Benny',
  detail: 'Something taps from beneath the ice. A tiny golem brushes snow from his head and reaches for your hand.',
  fixedCard: 'iceBenny',
  scene: 'frostbound-benny',
};

const fixed: readonly DevEvent[] = [
  { id: 'frostbound-benny', title: bennyRoom.title, type: 'Region', rarity: 'Rare', location: 'Gilded Lowlands or Glacier March', art: 'frostbound-benny',
    description: bennyRoom.detail, curio: { room: bennyRoom, region: 'Glacier March', alternateRegion: 'Gilded Lowlands', once: true, source: 'curio' },
    choices: [{ label: 'Take Benny', detail: 'Add Ice Benny to your run deck. He hits the nearest adjacent enemy.' }, leave] },
  {id:'campfire',title:'Campfire',type:'Area',rarity:'Common',art:'campfire',location:'Roadside and boss approaches',
    description:'Choose one action before leaving.',
    choices:[{label:'Rest',detail:'Heal ' + CAMPFIRE_HEAL_PERCENT + '% of max HP.'},
      {label:'Explore',detail:'Find an event or risk an ambush.'},
      {label:'Manage stash',detail:'Set cards aside until the next rest site. Starts with ' + BASE_STASH_CAPACITY + ' slot.'}]},
  {id:'hell-artifacts',title:'Artifacts from Hell',type:'Triggered',rarity:'Common',art:'hell',location:'Hell',
    character:'One of the six Sins',trigger:'Begin a new Story run.',description:'Take one artifact to Earth. This run only.',
    choices:HELL_ARTIFACTS.map(item => ({label:item.name,detail:item.detail}))},
  {id:'altar',title:'Dark Altar',type:'Global',rarity:'Uncommon',art:'ruins',
    description:'The altar offers a card for the journey.',choices:claim},
  {id:'pandora',title:"Pandora's Box",type:'Global',rarity:'Epic',art:'pandora',
    description:'It once held the evils of the world.',
    choices:[{label:'Open the box',detail:'Pay once. Roll an unknown outcome.'},leave]},
  {id:'vault-cache',title:'Main-path Card Cache',type:'Region',rarity:'Uncommon',art:'cache',location:'Gilded Lowlands',
    description:'Open one cache at each of the first three stops. The third holds the Vault Key.',choices:claim},
  {id:'vault',title:'The Gilded Vault',type:'Triggered',rarity:'Legendary',art:'vault',location:'Gilded Lowlands',
    character:'Greed the Gold Glutton',trigger:'Open all three main-path card caches.',
    description:'Beyond a half-open door, torchlight glints off heaps of gold. You hear someone counting.',
    choices:[{label:'Go inside',detail:'Enter the vault.'},{label:'Walk away',detail:'Return to the region without entering.'}]},
  {id:'greed-bargain',title:'A Door into Gold',type:'Triggered',rarity:'Rare',art:'vault',location:'Gilded Lowlands',
    character:'Greed the Gold Glutton',trigger:'Find a room where Greed offers his bargain.',description:'Greed offers to hold onto one of your cards.',
    choices:[{label:'Surrender card',detail:'Recover the selected card in Hell if this run ends in death.'},leave]},
  {id:'reliquary',title:'The Unclaimed Reliquary',type:'Triggered',rarity:'Epic',art:'cache',
    trigger:'An eligible Curio or Inn exploration rolls the Hex Box after the opening stops, if not yet found.',
    description:'An iron box lies under a broken seal. A red hex still burns on the lid.',
    choices:[{label:'Continue',detail:'The Hex Box is awarded as a World Item.'}]},
  {id:'pilgrim-hearth',title:'Pilgrim Hearth',type:'Triggered',rarity:'Uncommon',art:'inn',location:'Wayside Inn',
    trigger:'Explore an Inn and roll the keepsake while you do not own the amulet.',
    description:'A small amulet hangs beside the hearth.',
    choices:[{label:'Continue',detail:'Pilgrim Hearth adds 10% max HP to Rest healing when equipped.'}]},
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
    if (i === 0) return {...roomRow(room,'Area','village-0','Village'), description:'A fire burns inside the wayside inn.',
      choices:[{label:'Rest',detail:'Heal ' + INN_HEAL_PERCENT + '% of max HP.'},
        {label:'Explore',detail:'Look around. You could find the Pilgrim Hearth amulet.'},
        {label:'Manage stash',detail:'Set cards aside until the next rest site.'}]};
    if (i === 1) return {...roomRow(room,'Area','village-1','Village'), description:'An Imbue merchant tends the forge.',
      choices:[{label:'Browse Imbues',detail:'Buy a card with run gold.'},
        {label:'Buy ' + BLACKSMITH_BOX_NAME,detail:'Reveal a random Imbue and apply it to one compatible deck card here.'},leave]};
    return roomRow(room,'Area','village-'+i,'Village');
  }),
  ...fixed,
  ...sins,
];

type CurioContext = { site: AreaSite; regionName?: string; fromRest?: true; weightedRarity?: true };
type CurioDraw = { id: string; room: RoomEvent };

/** Draw an unseen eligible event first, then draw uniformly from the full eligible pool. */
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState): CurioDraw;
// eslint-disable-next-line no-redeclare -- Overload preserves the guaranteed legacy result.
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState, curated: boolean): CurioDraw | undefined;
// eslint-disable-next-line no-redeclare -- Implementation of the overloads above.
export function drawCurioEvent(context: CurioContext, seen: readonly string[], seed: RngState, curated = false): CurioDraw | undefined {
  const terrain = areaTerrain(context.site);
  const eligible = (curated ? EVENT_LIBRARY : LEGACY_CURIO_EVENTS).flatMap(entry => {
    const curio = entry.curio;
    if (!curio || (entry.type === 'Triggered' || entry.type === 'Quest Events') || (curio.terrain && curio.terrain !== terrain)
      || (curio.region && curio.region !== context.regionName && curio.alternateRegion !== context.regionName) || (curio.once && seen.includes(entry.id))
      || (curio.source === 'curio' && context.fromRest)) return [];
    const room = entry.id === 'frostbound-benny' && context.regionName === 'Gilded Lowlands'
      ? { ...curio.room, detail: 'A crate bound south split on the road. A tiny northern waymarker taps from inside the ice. When you free him, he lights the path at your feet.' }
      : curio.room;
    return [{ id: entry.id, room, rarity: entry.rarity }];
  });
  if (!eligible.length) return undefined;
  const visited = new Set(seen);
  if (context.weightedRarity) {
    const [tierRoll, next] = nextFloat(seed);
    const [eventRoll] = nextFloat(next);
    const selected = rollRatedEvent(eligible, tierRoll, eventRoll, entry => !visited.has(entry.id)).event;
    return selected ? { id: selected.id, room: selected.room } : undefined;
  }
  const unseen = eligible.filter(event => !visited.has(event.id));
  const selected = pickOne(seed, unseen.length ? unseen : eligible)[0];
  return { id: selected.id, room: selected.room };
}

/** Store coverage once, not a growing log of duplicate rolls. */
export function recordCurioEvent(seen: readonly string[], id: string): readonly string[] {
  return seen.includes(id) ? seen : [...seen, id];
}
