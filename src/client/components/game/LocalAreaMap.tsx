import { locationDisplayName } from '../../lib/locationDisplayName';
import { eventIllustration } from './menu/eventIllustrations';
import { fightStartLabel } from '../../../shared/game/battleTrials';
import { BATTLE_TRIAL_WAVES, SIEGE_BALLISTA_FINALE_CONQUEST_VERSION, battleTrialWaveCount, type BattleTrial } from '../../../shared/constants/battleTrials';
import { CAMPAIGN_REGION_NAMES } from '../../../shared/game/regionBalance';
import { isSharedServiceRoom, REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from '../../../shared/game/mapShops';
import { createPortal } from 'react-dom';
import type { AreaTrail } from '../../../shared/game/run';
import type { CardId } from '../../../shared/game/cards';
import { hasSinTheme, useLocalAreaAudio, useSinTheme } from '../../lib/mapAudio';
import { playDoorFor } from '../../lib/gameAudio';
import { Fragment, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { areaTerrain, encounterNode, type AreaMapNode, type AreaTerrain } from '../../../shared/game/areaMap';
import { type AreaBranchSeed } from '../../../shared/game/areaBranches';
import { bossCityLayout, bossCityLinks, isStreetCity, type BossCityLayout } from '../../../shared/game/bossCity';
import { BOSS_CITY_ROWS } from '../../../shared/constants/bossCity';
import { BossCityGround, TallBoard } from './BossCityPlan';
import { spacePins } from '../../../shared/game/pinSpacing';
import { STORY_POLISH_CONQUEST_VERSION, type AreaApproach, type AreaBattle, type AreaSite, type RoomEvent } from '../../../shared/game/conquestAreas';
import { Button } from '../ui/Button';
import { Glyph } from '../ui/Glyph';
import { ItemInfoPopover } from '../ui/ItemInfoPopover';
import { getHero } from '../../../shared/game/heroes';
import { HeroFigure } from './combat/HeroFigure';
import { FIGURE_BOUNDS } from '../../content/figureBounds';
import { BODY_HEIGHT, BODY_WIDTH } from '../../lib/heroFigure';
import { drawSizeOf } from '../../content/heroLooks';
import { regionalSpriteOf } from '../../content/regionalSprites';
import geonosisMapArt from '../../assets/heroes/grandangel-geonosis.webp';
import cambielMapArt from '../../assets/heroes/grandangel-cambiel.webp';
import khanMapArt from '../../assets/heroes/archangels/general-khan.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { AreaArrival } from './AreaArrival';
import { curioDesignsWithExtras, curioSetting } from '../../../shared/game/curioDesign';
import { showsStopLandmark, type PinScene } from '../../../shared/game/mapPinArt';
import { AreaStopLandmark } from './AreaStopLandmark';
import { AtlasLandmark } from './KingdomAtlas';
import { VillageFacade, villageFacadeKind } from './VillageFacade';
import { CurioLandmark } from './CurioLandmark';
import { AtlasCompass } from './WorldAtlas';
import { AtlasSettings } from './AtlasPlayerControls';
import openDoorArt from '../../assets/ui/map-door-open.svg';
import lockedDoorArt from '../../assets/ui/map-door-locked.svg';
import skirmishArt from '../../assets/ui/map-skirmish.svg';
import challengeArt from '../../assets/ui/map-challenge.svg';
import gauntletArt from '../../assets/ui/map-gauntlet.svg';
import siegeArt from '../../assets/ui/map-siege.svg';
import battleArt from '../../assets/ui/map-battle.svg';
import grandBattleArt from '../../assets/ui/map-grand-battle.svg';
import mainCacheArt from '../../assets/terrain/event-card-cache.webp';
import type { MapHandoff } from '../../lib/mapExpansion';
import './localAreaMap.css';
import './villageRouteLines.css';
import './regionalLocalMap.css';
import './areaAtlasStops.css';
import { RegionalLocalArt } from './RegionalLocalArt';
import { LOWLANDS_CHAMBERS } from './chamberRoomsLowlands';
import { DOMINION_CHAMBERS } from './chamberRoomsDominion';
import { SUMMIT_CHAMBERS } from './chamberRoomsSummit';
import { regionIndexOf } from '../../../shared/game/kingdom';
import { RiverBridgePlan } from './RiverBridgePlan';
import { GildedVaultPlan } from './GildedVaultPlan';
import { type OutdoorEdge } from '../../../shared/game/outdoorRouteLayout';
import { mainCacheBehindService, oneWayOutdoorRoutes, outdoorSideRouteClosed } from '../../../shared/game/outdoorRoutes';
import { VillagePlan } from './VillagePlan';
import { OutdoorTrailPlan } from './OutdoorTrailPlan';
import { WraithMapPin } from './WraithMapPin';
import { villagePatrolPreview, VILLAGE_ROUTE_ENTRY, VILLAGE_ROUTE_MARKET } from '../../../shared/game/villageRouteMap';
import { RoomEncounter } from './VillageInterior';
import { opensFixedMainCache, VAULT_CACHE_ID, VAULT_CACHE_ROOM } from '../../../shared/game/vaultCaches';
import { OUTDOOR_AREA_EXIT } from '../../../shared/game/roadsideCurios';
import { BOSS_REST_LABEL, MAP_VISIT_LABELS, MAP_VISITS_CONQUEST_VERSION, storyFightTier, type MapVisitKind } from '../../../shared/game/mapVisits';
import { battleNeedsRest, bossRestOpensFirst, CAMPFIRE_ROOM } from '../../../shared/game/restSites';
import { pinVisitKind, visitKind } from '../../../shared/game/mapVisitKind';
import { MapVisitIcon } from './MapVisitIcon';
import { MapNodeLegend } from './MapNodeLegend';
import { isUnknownStop, UNKNOWN_STOP_CLUE, UNKNOWN_STOP_LABEL } from '../../../shared/game/unknownStops';
import type { UnknownStopKind } from '../../../shared/constants/unknownStops';
import { routeSoFar } from '../../../shared/game/routeSoFar';
import { pointKey } from '../../../shared/game/nextStops';
import { buildAreaRouteLayout, routeReachOnMap } from '../../../shared/game/areaRouteLayout';
import { nextFightOpensFromStop } from '../../../shared/game/mapDoors';

type Interaction = { battle: number; approach?: AreaApproach; visited: readonly number[]; travelledRooms?: Readonly<Record<number, readonly number[]>> | undefined; onVisit: (room: number) => void };
type Passage = { label: string; kind: 'enter' | 'next' | 'exit'; onProceed: () => void };
type Props = {
  /** Fixed palette region (a ranked Daily, see dailyMapRegion); otherwise the region of branchSeed.stop. */
  paletteRegion?: number | undefined;
  onTownWell?: () => void;
  specialCurio?: { id: string; room: number; label: string } | undefined;
  mapShops?: boolean; bonusShopRegion?: number | undefined;
  passage?: Passage;
  clearedThrough?: number | undefined;
  trail?: AreaTrail | undefined;
  practiceCleared?: boolean;
  mapToolbar?: HTMLElement | null | undefined;
  roomEvent?: (RoomEvent & {result?:string;cardOffer?:CardId}) | undefined;
  roomCard?: CardId | undefined;
  onRoomCardChoice?: ((take:boolean)=>void) | undefined;
  site: AreaSite; battles: readonly AreaBattle[]; heading?: string;
  branchSeed?: AreaBranchSeed;
  currentRoom?: number | undefined;
  clearedBranchRoom?: number | undefined;
  restRoom?: number | undefined;
  onBack?: () => void; interaction?: Interaction; branching?: boolean; onApproach?: (approach: AreaApproach) => void; children?: ReactNode; mapHandoff?: MapHandoff;
};

const TERRAIN_LABEL: Record<AreaTerrain, string> = {
  road: 'Road', village: 'Village', city: 'City', citadel: 'Citadel', tunnels: 'Depths',
  bridge: 'Crossing', woods: 'Woodland', peak: 'Highlands',
};

function MapStopCopy({ info, flavor }: { info: ReactNode; flavor?: string | undefined }) {
  return <>
    <p>{info}</p>
    {flavor && <p className="local-area-flavor"><q>{flavor}</q></p>}
  </>;
}

const pointLinkId = (a: {x: number; y: number}, b: {x: number; y: number}) => [a.x,a.y,b.x,b.y].join(":");
// --- BOARD SCALE ---
/** SVG units per percent of board height on a one-screen map; a tall boss city multiplies it by its screens. */
const Y_UNIT = 4.2;
/** A point in the 800-wide map SVG; screens > 1 for the tall, scrolling boss city board. */
const nodePoint = (node: { x: number; y: number }, screens = 1) => (node.x * 8) + ' ' + (node.y * Y_UNIT * screens);

/** The stop type an Unknown pin may hide; encounters, bosses, the main cache and secrets always show. */
function unknownStopKind(node: AreaMapNode, battles: readonly AreaBattle[]): UnknownStopKind | undefined {
  if (node.kind === 'battle' || node.id.startsWith('boss-rest-') || node.id === VAULT_CACHE_ID || node.destination?.secret || node.destination?.greed) return undefined;
  const kind = visitKind(node, battles);
  return kind === 'boss' || kind === 'unknown' ? undefined : kind;
}

// --- CHAMBER PLAN ---
type ChamberRole = 'fight' | 'curio' | 'rest' | 'boss';
type ChamberShape = { outline: string; inset: string; details: string };
const CHAMBERS_BY_REGION: Readonly<Record<number, Record<ChamberRole, ChamberShape>>> = {
  ...LOWLANDS_CHAMBERS, ...DOMINION_CHAMBERS, ...SUMMIT_CHAMBERS,
};

/** Route roles stay legible even when the regional architecture changes. */
function chamberRole(node: AreaMapNode): ChamberRole {
  if (node.kind === 'skirmish') return 'fight'; // a lane guard copies its guarded stop's room
  if (node.room === CAMPFIRE_ROOM || node.id.startsWith('boss-rest-') || node.label === 'Rest Site') return 'rest';
  if (node.kind === 'battle' && /boss|guardian angel|dragon|champion/i.test(node.label)) return 'boss';
  return node.kind === 'battle' ? 'fight' : 'curio';
}

/** Shorten neighboring rooms on crowded lanes to leave a strip of visible corridor. */
function chamberHalfHeight(node: AreaMapNode, nodes: readonly AreaMapNode[], height: number, screens = 1): number {
  const gaps = nodes.filter(other => other.id !== node.id && Math.abs(other.x - node.x) < 14)
    .map(other => Math.abs(other.y - node.y) * Y_UNIT * screens);
  return Math.max(11, Math.min(height / 2, ...gaps.map(gap => gap / 2 - 3)));
}
/** Draws connected cutaway rooms beneath the unchanged encounter controls. */
function ChamberPlan({ nodes, terrain, region, map, edges, selected, travelled, exit, screens = 1, cityRows = BOSS_CITY_ROWS, openPoints }: {
  openPoints?: ReadonlySet<string> | undefined;
  nodes: readonly AreaMapNode[]; terrain: AreaTerrain; region: number; map: string;
  edges?: readonly OutdoorEdge[] | undefined; selected?: AreaMapNode | undefined; travelled?: ReadonlySet<string> | undefined; exit: { x: number; y: number };
  screens?: number; cityRows?: BossCityLayout['rows'];
}) {
  const stoneId = useId();
  const urban = terrain === "city" || terrain === "citadel";
  const entryY = urban ? 99 : 93;
  const chamberHeight = terrain === 'tunnels' ? 46 : 60;
  /** Routes a passage through a right-angle junction. */
  const yUnit = Y_UNIT * screens;
  const passage = (from: { x: number; y: number }, to: { x: number; y: number }, viaY = (from.y + to.y) / 2) =>
    from.y === to.y ? 'M' + nodePoint(from, screens) + ' H' + to.x * 8
      : 'M' + nodePoint(from, screens) + ' V' + viaY * yUnit + ' H' + to.x * 8 + ' V' + to.y * yUnit;
  const battles = nodes.filter(node => node.kind === 'battle');
  const boss = nodes.find(node => node.id === 'battle-1');
  const branching = nodes.some(node => node.approach !== undefined);
  const sideEntry = branching && nodes.some(node => node.id === 'boss-rest-1');
  const restBefore = (battle: AreaMapNode) => nodes.find(node => node.id === 'boss-rest-' + battle.battle) ?? battle;
  const link = (from: {x: number; y: number}, to: {x: number; y: number}, viaY?: number): OutdoorEdge => ({ id: pointLinkId(from,to), path: passage(from,to,viaY), target: to });
  const streetCity = screens > 1;
  const links = streetCity ? bossCityLinks(nodes, cityRows.entry, exit, cityRows.wall).map(({ from, to, viaY }) => link(from, to, viaY))
    : branching && boss ? nodes.filter(node => node.approach !== undefined).map(node => {
    const destination = node.kind === 'battle'
      ? nodes.find(candidate => candidate.kind === 'curio' && candidate.approach === node.approach) ?? restBefore(boss) : restBefore(boss);
    return link(node, destination);
  }) : battles.slice(1).map((node, index) => link(battles[index]!, restBefore(node)));
  if (!streetCity) nodes.filter(node => node.kind !== 'battle' && node.approach === undefined).forEach(node => {
    const battle = node.kind === 'curio' && node.skirmish
      ? nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle)
      : battles.find(candidate => candidate.battle === node.battle);
    if (battle) links.push(link(battle, node));
  });
  if (streetCity) { /* bossCityLinks already joined the entry, the streets and the exit. */ }
  else if (branching) nodes.filter(node => node.kind === 'battle' && node.approach !== undefined)
    .forEach(node => links.push(link({ x: 50, y: entryY }, node)));
  else if (battles[0]) links.push(link({ x: urban ? battles[0].x : 50, y: entryY }, restBefore(battles[0])));
  const last = battles.at(-1);
  if (!streetCity && last && last.approach === undefined) links.push(link(last, exit));
  const height = 420 * screens;
  return <svg className="local-area-ink local-area-floorplan" viewBox={'0 0 800 ' + height} preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id={stoneId} width="56" height="32" patternUnits="userSpaceOnUse">
      <path className="chamber-masonry" d="M0 0h56m0 16H0m17-16v16m26 0v16"/>
    </pattern></defs>
    {urban && <path d={'M0 0h800v' + (streetCity ? cityRows.wall * yUnit : height) + 'H0Z'} fill={'url(#'+stoneId+')'} />}
    {streetCity && <BossCityGround yUnit={yUnit} wall={cityRows.wall} />}
    <RegionalLocalArt map={map} terrain={terrain}/>
    {(['wall', 'floor', 'guide'] as const).map(layer => <Fragment key={layer}>
      {(edges ?? links).map(edge => {
        const lane = edge.room && nodes.find(node => node.id === edge.room?.id);
        const active = travelled ? travelled.has(edge.id) : selected !== undefined && (urban ? lane !== undefined && lane.room === selected.room && lane.battle === selected.battle
          : edge.target?.x === selected.x && edge.target?.y === selected.y);
        // OPEN ROAD (Sam, 2026-12-08): a road into a stop you can take right now is drawn blue.
        const isOpen = !lane?.closed && edge.target !== undefined && (openPoints?.has(edge.target.x + ',' + edge.target.y) ?? false);
        return <g key={edge.id} className="chamber-path" data-edge={edge.id} data-closed={lane?.closed || undefined} data-active={active || undefined} data-open={isOpen || undefined}>
          <path className={'local-area-passage-' + layer} d={edge.path} vectorEffect={layer === 'guide' ? 'non-scaling-stroke' : undefined}/>
          {layer === 'guide' && edge.arrow && !lane?.closed && <path className="local-area-route-arrow" d={edge.arrow}/>}
        </g>;
      })}
    </Fragment>)}
    {last && <g className="chamber-exit-arch" transform={'translate(' + nodePoint(exit, screens) + ')'}>
      <path d="M-27 10v-14l9-10h36l9 10v14l-5 4h-44Z"/>
      <path d="M-20 9V-2l6-6h28l6 6v11"/>
    </g>}
    {branching && last && <>
      <path className="local-area-route-arrow" d={`M396 ${(exit.y + 5.5) * yUnit}l4 -4 4 4`}/>
      <path className="local-area-route-arrow" d={`M396 ${height - 10}l4 -4 4 4`}/>
    </>}
    {nodes.map(node => {
      const role = chamberRole(node);
      const shape = (CHAMBERS_BY_REGION[region] ?? LOWLANDS_CHAMBERS[0])[role];
      const halfHeight = chamberHalfHeight(node, nodes, chamberHeight, screens);
      return <g key={node.id} className="regional-chamber" data-chamber-role={role} data-chamber-region={region}
        data-closed={node.closed || undefined} transform={'translate(' + nodePoint(node, screens) + ')'}>
        <g transform={`scale(1 ${halfHeight / 30})`}>
          <path className="regional-chamber-shadow" d={shape.outline} transform="translate(0 2)"/>
          <path className="local-area-chamber" d={shape.outline}/>
          <path className="regional-chamber-inset" d={shape.inset}/>
          <path className="local-area-room-detail" d={shape.details}/>
        </g>
        <path className="local-area-door" d={`M-9 ${halfHeight}h18 M-9 ${-halfHeight}h18`}/>
        {sideEntry && node.id === 'boss-rest-1' && <path className="local-area-door" d="M-56-6v12m112-12v12"/>}
        {sideEntry && node.kind === 'curio' && node.approach !== undefined &&
          <path className="local-area-door" d={node.x < 50 ? 'M56-6v12' : 'M-56-6v12'}/>}
        <path className="local-area-room-detail" d={`M-11 ${halfHeight-3}v6m22-6v6 M-11 ${-halfHeight-3}v6m22-6v6`}/>
      </g>;
    })}
  </svg>;
}

/** Map art follows the terrain without moving any of the encounter controls. */
function MapInk({ terrain, nodes, name, selected, edges, travelled, region, map, exit, screens = 1, cityRows, openPoints }: {
  /** "x,y" of every stop the player can go to now; roads into them draw blue. */
  openPoints?: ReadonlySet<string> | undefined;
  terrain: AreaTerrain; nodes: readonly AreaMapNode[]; name: string; selected?: AreaMapNode | undefined;
  edges?: readonly OutdoorEdge[] | undefined;
  travelled?: ReadonlySet<string> | undefined;
  region: number; map: string; exit: { x: number; y: number }; screens?: number; cityRows?: BossCityLayout['rows'] | undefined;
}) {
  if (terrain === 'bridge') return <RiverBridgePlan nodes={nodes} edges={edges} active={selected} travelled={travelled} />;
  if (terrain === 'village') return <VillagePlan nodes={nodes} name={name} selected={selected} />;
  if (terrain === 'road' || terrain === 'woods' || terrain === 'peak') return <OutdoorTrailPlan terrain={terrain} nodes={nodes} selected={selected} edges={edges} travelled={travelled} map={map} />;
  return <>
    <ChamberPlan terrain={terrain} nodes={nodes} region={region} map={map} edges={edges} selected={selected} travelled={travelled} exit={exit} screens={screens} openPoints={openPoints} {...(cityRows && { cityRows })} />
    <svg className="local-area-ink" viewBox={'0 0 800 ' + 420 * screens} preserveAspectRatio="none" aria-hidden="true">
      {nodes.filter(node => node.closed).map(node => <g key={node.id} transform={'translate(' + nodePoint(node, screens).replace(' ', ',') + ')'}>
        <path className="local-area-shut-door" d="M-12-33h24m-21-6 18 12m0-12-18 12" />
      </g>)}
    </svg>
  </>;
}

/** Use the village artwork itself as the access point on the trail. */
function VillageStopArt({ node }: { node: AreaMapNode }) {
  const service = node.kind === 'building';
  return <svg className="village-stop-art" viewBox={service ? "-44 -57 88 77" : "-30 -36 60 43"} aria-hidden="true">
    {service ? <VillageFacade kind={villageFacadeKind(node.room)} x={0} y={0} />
      : <CurioLandmark type={node.destination?.heal ? "healer" : "cache"} x={0} y={0} />}
  </svg>;
}

function cityBossSprite(battle: AreaBattle | undefined) {
  const id = battle?.waves.flatMap(wave => wave.heroIds).findLast(hero => getHero(hero).tier === "boss");
  if (!id) return undefined;
  const sprite = id === 'grandangelCambiel' ? cambielMapArt
    : id === 'grandangelGeonosis' ? geonosisMapArt : regionalSpriteOf(id);
  const bounds = FIGURE_BOUNDS[id];
  const size = bounds?.size ?? drawSizeOf({ heroId: id });
  const width = BODY_WIDTH[size];
  const fittedFigure = bounds ? <span style={{
    inset: '50% auto auto 50%',
    width: 'auto',
    aspectRatio: width / BODY_HEIGHT,
    transform: `translate(${-100 * (bounds.x + bounds.width / 2) / width}%, ${-100 * (bounds.y + bounds.height / 2) / BODY_HEIGHT}%)`,
  }}><HeroFigure heroId={id} size={size} /></span> : <HeroFigure heroId={id} size={size} />;
  return <span className="atlas-city-boss-sprite" data-city-boss={id} aria-hidden="true">
    {id === 'twinAxeKnight'
      ? <ProgressiveImg src={khanMapArt} alt="" width={450} height={300} draggable={false} />
      : sprite ? <img src={sprite} alt="" draggable={false} /> : fittedFigure}
  </span>;
}

const TRIAL_ART = {
  challenge: challengeArt,
  gauntlet: gauntletArt,
  siege: siegeArt,
} satisfies Record<BattleTrial, string>;

const TRIAL_PREVIEW = {
  challenge: { difficulty: 'Moderate', info: 'Defeat an Officer or Elite. Win better cards and gear.', flavor: 'A captain bars the trail and dares you to pass.' },
  gauntlet: { difficulty: 'Hard', info: 'Defeat a commander in the final wave. Win better cards and gear.', flavor: 'Squad after squad holds the road.' },
  siege: { difficulty: 'Very Hard', info: 'Defeat the garrison and break the siege line for the best non-boss rewards.', flavor: 'The garrison has dug in for a long fight.' },
} satisfies Record<BattleTrial, { difficulty: string; info: string; flavor: string }>;

function nodeTrial(node: AreaMapNode, battle: AreaBattle | undefined) {
  return node.skirmish?.trial ?? node.trial ?? (node.kind === 'battle' && node.approach === undefined ? battle?.trial : undefined);
}

/** Side routes store their own trial, not the main encounter the route surrounds. */
function encounterArt(node: AreaMapNode, battle: AreaBattle | undefined) {
  if (node.kind !== 'battle' && node.kind !== 'skirmish') return undefined;
  const trial = nodeTrial(node, battle);
  if (trial) return TRIAL_ART[trial];
  if (node.kind === 'skirmish') return skirmishArt;
  if (node.approach !== undefined || battle?.villageStage === 'approach') return skirmishArt;
  if (battleNeedsRest(battle) || battle?.finish === 'endless-boss') return grandBattleArt;
  const tier = storyFightTier(battle?.waves.length ?? 1);
  return tier === 'Grand Battle' ? grandBattleArt : tier === 'Regimental' ? battleArt : skirmishArt;
}

/** A map pin shows either the present action or a future point to inspect. */
function LocalPin({ node, status, reachable, selected, diagram, popup, kind, buildingArt, stopArt, fightArt, actionLabel, patrol, onClick }: {
  node: AreaMapNode; status: string; reachable?: boolean; selected: boolean; diagram?: boolean; popup?: boolean; kind?: MapVisitKind; buildingArt?: boolean; stopArt?: ReactNode; fightArt?: string | undefined; actionLabel?: string | undefined; patrol?: boolean; onClick: (button: HTMLButtonElement) => void;
}) {
  return <button type="button" className="local-area-pin" data-node-id={node.id} data-building-art={buildingArt || Boolean(stopArt) || undefined} style={{ left: node.x + '%', top: patrol ? `max(${node.y}%, 78px)` : node.y + '%' }}
    data-village-patrol={patrol || undefined} data-kind={node.kind} data-visit={kind} data-status={status} data-reachable={reachable || undefined} data-fork={node.fork !== undefined || undefined} aria-disabled={status === 'Closed' || undefined}
    aria-label={actionLabel ?? node.label + ', ' + (kind && MAP_VISIT_LABELS[kind] !== node.label ? MAP_VISIT_LABELS[kind] + ', ' : '') + status + (node.fork !== undefined ? ', choose one path; the other closes' : '')} aria-pressed={selected} aria-haspopup={popup ? 'dialog' : undefined} onClick={event => onClick(event.currentTarget)}>
    {/* Curio pins always get stopArt (showsStopLandmark), so none falls back to the old "?" mark. */}
    {stopArt ?? (buildingArt ? <VillageStopArt node={node} />
      : fightArt ? <span className="local-area-pin-icon" aria-hidden="true"><img className="map-marker-art local-fight-art" src={fightArt} alt="" /></span>
      : kind ? <span className="local-area-pin-icon" aria-hidden="true"><MapVisitIcon kind={kind}/></span>
      : node.kind === 'building' && !diagram ? <AtlasLandmark mark={node.room === 2 ? 'hold' : node.room === 1 ? 'city' : 'village'} />
      : <span className="local-area-pin-icon" aria-hidden="true">
        {node.kind === 'building' ? <Glyph name={node.room === 1 ? 'flame' : node.room === 2 ? 'altar' : 'heart'} />
          : <Glyph name={patrol || node.kind === 'skirmish' || (node.battle === 0 && node.approach !== undefined) || ['Encounter', 'Gate Watch'].includes(node.label) ? 'sword' : 'skull'} />}
      </span>)}
    <span>{actionLabel ?? node.label}</span>
    {status === 'Closed' && <small>Closed</small>}
  </button>;
}


/** Before travel this is an inspection map; after a battle its pins are visitable. */
export function LocalAreaMap({ paletteRegion, site, battles, heading = locationDisplayName(site.name), onBack, interaction, branching, onApproach, children, mapHandoff, branchSeed, currentRoom, clearedBranchRoom, passage, roomEvent, roomCard, onRoomCardChoice, mapToolbar, clearedThrough, trail, practiceCleared, restRoom, mapShops, bonusShopRegion, onTownWell, specialCurio }: Props) {
  const [selection, setSelection] = useState<string>();
  const [dismissedRoom, setDismissedRoom] = useState<number>();
  const [details, setDetails] = useState<{ id: string; anchor: HTMLButtonElement }>();
  const [helpAnchor, setHelpAnchor] = useState<HTMLButtonElement>();
  const [arrival, setArrival] = useState<Passage | "choose-route" | "preview-entry">();
  const [doorAnchor, setDoorAnchor] = useState<HTMLButtonElement>();
  const [exitAnchor, setExitAnchor] = useState<HTMLButtonElement>();
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [heading]);
  const terrain = areaTerrain(site);
  const region = paletteRegion ?? (branchSeed ? regionIndexOf(branchSeed.stop) : 0);
  // A sin's lair (Gilded Vault, Heart of the Marsh) plays that sin's theme instead of the area score.
  const inThemedLair = hasSinTheme(site.secretBoss);
  useLocalAreaAudio(site.map, !inThemedLair);
  useSinTheme(site.secretBoss, inThemedLair);
  const classified = (branchSeed?.version ?? 0) >= MAP_VISITS_CONQUEST_VERSION;
  const cacheIsCurio = (branchSeed?.version ?? 0) >= STORY_POLISH_CONQUEST_VERSION;
  // Older runs open a fixed Card Cache scene at the main-path Curio; newer runs roll it like any other Curio.
  const fixedCacheScene = opensFixedMainCache(branchSeed, currentRoom);
  const route = interaction ?? (trail && {
    battle: trail.battle, approach: trail.approach, visited: trail.rooms[trail.battle] ?? [], travelledRooms: trail.rooms,
  });
  // Stops and roads come from the shared builder, so tests walk exactly the map drawn here.
  const layout = buildAreaRouteLayout({ site, battles, branching: Boolean(branching || interaction?.approach !== undefined),
    branchSeed, mapShops, bonusShopRegion, restRoom, route, clearedBranchRoom });
  const { forwardVillage, crossing, gildedVault, mainCache, generated, positions, graph, outdoorLayout } = layout;
  const committedBuilding = interaction?.visited.find(room => room >= 0 && room < 3);
  const requiredBranch = generated.find(node => node.kind === 'curio' && node.fork !== undefined &&
    (committedBuilding === 0 ? node.x < 50 : committedBuilding === 2 && node.x > 50));
  const lockedPatrol = forwardVillage && interaction?.battle === 0 && (committedBuilding === undefined ||
    (requiredBranch !== undefined && !interaction.visited.includes(requiredBranch.room!)));
  const oneWay = oneWayOutdoorRoutes(site, branchSeed?.version);
  // BOSS CITY (v121): a tall, scrolling board whose stops arrive already laid out.
  const streetCity = isStreetCity(battles);
  const cityLayout = streetCity ? bossCityLayout(battles) : undefined;
  const screens = cityLayout?.screens ?? 1;
  const approachCity = (terrain === 'city' || terrain === 'citadel') && positions.some(node => node.approach !== undefined);
  const upperCurios = positions.filter(node => node.kind === 'curio' && node.battle === 1);
  const upperLanes = upperCurios.length === 1 ? [72] : upperCurios.length === 2 ? [24, 76]
    : upperCurios.length === 3 ? [17, 34, 78] : [13, 31, 69, 87];
  const baseNodes = graph?.nodes ?? outdoorLayout?.nodes ?? (approachCity && !streetCity ? positions.map(node =>
    node.kind === 'curio' && node.battle === 1
      ? { ...node, x: upperLanes[upperCurios.indexOf(node)] ?? node.x, y: 21 }
      : node.id === 'battle-1' ? { ...node, y: 41 }
        : node.kind === 'curio' && node.battle === 0 ? { ...node, y: 59 }
          : node) : positions);
  // Free-placed maps nudge clashing pins apart; laid-out routes already keep their rows clear.
  const spacedNodes = graph || outdoorLayout || streetCity ? baseNodes : spacePins(baseNodes, [OUTDOOR_AREA_EXIT]);
  const namedNodes = spacedNodes.map(node => {
    const patrol = villagePatrolPreview(node, battles[node.battle]);
    return patrol ? { ...node, label: patrol.name } : node;
  });
  const visibleNodes: AreaMapNode[] = specialCurio && interaction ? [...namedNodes, {
    ...specialCurio, kind: 'curio', battle: interaction.battle, x: 82, y: 44,
  }] : namedNodes;
  const nodes = !classified ? visibleNodes : [...visibleNodes, ...visibleNodes.flatMap((node): AreaMapNode[] =>
    visitKind(node, battles) !== 'boss' ? [] : [{ id: 'boss-rest-' + node.battle, label: BOSS_REST_LABEL, kind: 'building',
      battle: node.battle, x: node.x, y: streetCity ? node.y + (cityLayout?.rows.respiteGap ?? BOSS_CITY_ROWS.respiteGap) : Math.min(93, node.y + (approachCity ? 18 : 15)) }])];
  const curioArtSetting = curioSetting(site.map, site.kind === 'city' || site.kind === 'capital' || terrain === 'tunnels');
  // Cache and secret-door Curios draw from a second seed so the regular Curios keep their art.
  const curioNodes = nodes.filter(node => visitKind(node, battles) === 'curio');
  const isExtraCurio = (node: AreaMapNode) => node.id === VAULT_CACHE_ID || Boolean(node.destination?.secret);
  const curioArt = curioDesignsWithExtras(JSON.stringify([branchSeed?.dailyKey, branchSeed?.stop, branchSeed?.attempt, site.name, site.map]),
    curioNodes.filter(node => !isExtraCurio(node)).map(node => node.id), curioNodes.filter(isExtraCurio).map(node => node.id),
    curioArtSetting, branchSeed ? region : undefined);
  const selected = nodes.find(node => node.id === selection);
  const detailNode = nodes.find(node => node.id === details?.id);
  const detailBattle = detailNode ? battles[detailNode.battle] : undefined;
  const detailPatrol = villagePatrolPreview(detailNode, detailBattle);
  const detailTrial = detailNode && nodeTrial(detailNode, detailBattle);
  const detailTrialPreview = detailTrial && TRIAL_PREVIEW[detailTrial];
  const detailIsFight = detailNode?.kind === 'battle' || detailNode?.kind === 'skirmish';
  const detailIsBoss = detailNode && visitKind(detailNode, battles) === 'boss';
  const detailTrialBattle = detailNode?.skirmish ?? (detailNode?.approach === undefined ? detailBattle : undefined);
  const detailWaves = detailTrial ? (detailTrialBattle?.trial === detailTrial ? detailTrialBattle.waves.length : battleTrialWaveCount(detailTrial, branchSeed?.rulesVersion ?? branchSeed?.version ?? 0, branchSeed?.shortTrials))
    : detailIsBoss || (detailNode?.kind === 'battle' && detailNode.approach === undefined)
      ? detailBattle?.waves.length ?? 1 : 1;
  const newTrialWaves = detailTrial ? BATTLE_TRIAL_WAVES[detailTrial] : undefined;
  const usesOlderWaveCount = newTrialWaves !== undefined && detailWaves > newTrialWaves;
  const detailDifficulty = detailIsBoss ? 'Boss' : detailTrialPreview?.difficulty
    ?? (detailWaves > 10 ? 'Very Hard' : detailWaves > 5 ? 'Hard' : 'Standard');
  const pendingCurio = clearedBranchRoom !== undefined && !interaction?.visited.includes(clearedBranchRoom);
  const routeVisits = pendingCurio && interaction ? [...interaction.visited, clearedBranchRoom] : interaction?.visited ?? [];
  const clearedGuard = interaction && pendingCurio ? nodes.find(node => node.kind === 'skirmish' &&
    node.room === clearedBranchRoom && node.battle === interaction.battle) : undefined;
  const currentNode = interaction ? clearedGuard ?? nodes.find(node => currentRoom !== undefined && (node.kind === 'curio' || node.kind === 'building') && node.room === currentRoom && node.battle === interaction.battle)
    ?? encounterNode(nodes, interaction.battle, interaction.approach) : undefined;
  const pinBesideEncounter = Boolean(graph && (currentNode?.kind === 'battle' || currentNode?.kind === 'skirmish'));
  // The visit button's label (and the door it opens) for the stop in the popover.
  const visitLabel = detailNode ? detailNode.kind === 'skirmish' ? 'Start ' + detailNode.label.toLowerCase() : classified && visitKind(detailNode,battles) === 'rest' ? (detailNode.room === REGIONAL_INN_ROOM ? 'Enter Inn' : detailNode.id.startsWith('boss-rest-') ? 'Enter ' + BOSS_REST_LABEL : 'Enter Rest Site') : detailNode.room === REGIONAL_SMITH_ROOM ? 'Enter Blacksmith' : detailNode.skirmish ? forwardVillage ? fightStartLabel(detailNode.skirmish.trial) : 'Commit to this route' : detailNode.kind === 'building' ? 'Enter building' : detailNode.label === 'Shop' ? 'Enter Shop' : 'Explore' : 'Explore';
  const hasForks = nodes.some(node => node.fork !== undefined);
  const canStartRoute = !!onApproach && selected?.kind === 'battle' && selected.approach !== undefined;
  const routePassage: Passage | undefined = onApproach && canStartRoute ? {
    label: fightStartLabel(selected.trial), kind: 'enter', onProceed: () => onApproach(selected.approach!),
  } : undefined;
  const door = passage ?? routePassage;
  const encounter = nodes.find(node => node.kind === 'battle' && node.approach === undefined);
  const skirmishClue = terrain === 'woods' ? 'A twig snaps. A patrol is close.' : terrain === 'bridge' ? 'Boots ring on the far span.'
    : terrain === 'tunnels' ? 'An iron heel scrapes in the dark.' : 'Bootsteps approach. They have not seen you yet.';
  const curioClue = terrain === 'woods' ? 'The undergrowth parts where no trail runs.' : terrain === 'peak' ? 'Something catches the light between the stones.'
    : terrain === 'tunnels' ? 'A faint glimmer cuts through the dark.' : 'Something off the beaten path catches your eye.';
  const nextEncounter = interaction && nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle + 1);
  const patrolDoor = door?.kind === 'next' && nextEncounter
    ? villagePatrolPreview(nextEncounter, battles[nextEncounter.battle]) : undefined;
  const doorName = patrolDoor?.name ?? door?.label;
  const village = terrain === 'village';
  const cityScene = (terrain === "city" || terrain === "citadel") && !gildedVault;
  const atlasStops = !village && !cityScene;
  const pinScene: PinScene = village ? 'village' : cityScene ? 'city' : 'atlas';
  const usesServiceArt = (node: AreaMapNode) => visitKind(node, battles) === 'shop' || /\b(inn|blacksmith)\b/i.test(node.label);
  const showPermanentExit = nodes.some(node => node.kind === 'battle') || village;
  const permanentExit = layout.exit;
  const cityBossAction = approachCity && cityScene && door?.kind === 'next' && nextEncounter &&
    visitKind(nextEncounter, battles) === 'boss' ? nextEncounter : undefined;
  // Outside villages the next fight is entered from its own map stop, not from a separate door beside it.
  const nextFightAction = cityBossAction ?? (nextEncounter && nextFightOpensFromStop(terrain, door?.kind, true) ? nextEncounter : undefined);
  const doorPoint = village ? door?.kind === 'exit' ? permanentExit : door?.kind === 'next' && nextEncounter ? nextEncounter : VILLAGE_ROUTE_ENTRY
    : door?.kind === 'exit' ? showPermanentExit ? permanentExit : { x: 50, y: 10 }
    : door?.kind === 'next' && nextEncounter ? { x: nextEncounter.x > 68 ? nextEncounter.x - 13 : nextEncounter.x + 13, y: nextEncounter.y }
      : layout.entry;
  const doorStart = door?.kind === 'next' ? nextEncounter : routePassage ? selected : encounter;
  const doorTrail = !nextFightAction && !village && doorStart && door && (door.kind === 'next' || (cityScene && door.kind === 'enter')) ? 'M' + nodePoint(doorStart, screens) + ' Q' + nodePoint({ x: doorPoint.x, y: doorStart.y }, screens) + ' ' + nodePoint(doorPoint, screens)
      : undefined;
  // --- BOSS REST SITE ---
  // The boss's Rest Site has no room of its own: facing a single-wave boss opens it first, so it shares the boss door.
  const isBossRestEntry = (node: AreaMapNode) => node.id.startsWith('boss-rest-') && door?.kind === 'next' && !lockedPatrol &&
    nextEncounter?.battle === node.battle && bossRestOpensFirst(battles[node.battle]);
  // --- ROUTE POSITION ---
  // On laid-out route maps, what the player can enter follows from one rule: roads forward from where they stand.
  const routeProgress = interaction && { battle: interaction.battle, visited: interaction.visited, clearedGuard };
  const routeReach = routeProgress && layout.roads.length ? routeReachOnMap(layout, nodes, routeProgress, currentNode) : undefined;
  const status = (node: AreaMapNode) => {
    if (isBossRestEntry(node)) return 'Available';
    if (node.id.startsWith('boss-rest-')) return (clearedThrough ?? interaction?.battle ?? -1) >= node.battle ? 'Passed' : 'Before Boss';
    if (!interaction && node.kind === 'battle' && clearedThrough !== undefined && node.battle <= clearedThrough) return 'Defeated';
    if (!interaction) return onApproach && node.kind === 'battle' && node.approach !== undefined ? 'Available' : 'Preview';
    if (node.approach !== undefined && node.approach !== interaction.approach) return 'Other route';
    if (node.battle < interaction.battle) return 'Passed';
    if (node === nextFightAction) return 'Available';
    if (node.battle > interaction.battle) return 'Ahead';
    if (node.kind === 'battle' || (node.kind === 'skirmish' && clearedBranchRoom !== undefined && node.room === clearedBranchRoom)) return 'Defeated';
    // A stop no road leads forward to (a branch the player walked past) is closed.
    if (routeReach?.closed.has(node)) return 'Closed';
    if (node.room === REGIONAL_INN_ROOM && interaction.visited.includes(CAMPFIRE_ROOM)) return 'Closed';
    if (oneWay && node.room !== undefined && node.room !== CAMPFIRE_ROOM && !isSharedServiceRoom(node.room) && outdoorSideRouteClosed(node.room, routeVisits.filter(room => !isSharedServiceRoom(room)))) return 'Closed';
    if ((outdoorLayout || graph) && node.id === VAULT_CACHE_ID && mainCacheBehindService(VAULT_CACHE_ROOM, interaction.visited)) return 'Closed';
    if (classified && visitKind(node,battles) === 'rest' && node.room !== REGIONAL_INN_ROOM && restRoom !== undefined && restRoom !== node.room) return 'Closed';
    if (forwardVillage && interaction.battle === 0) {
      if (node.kind === 'building' && !isSharedServiceRoom(node.room ?? -1) && committedBuilding !== undefined && node.room !== committedBuilding) return 'Closed';
      if (node.fork !== undefined && (committedBuilding === undefined || node.room !== requiredBranch?.room)) return committedBuilding === undefined ? 'Ahead' : 'Closed';
    }
    if (node.fork !== undefined && nodes.some(sibling => sibling.fork === node.fork && sibling.room !== node.room &&
      sibling.room !== undefined && routeVisits.includes(sibling.room))) return 'Closed';
    return node.room !== undefined && interaction.visited.includes(node.room) ? 'Visited' : 'Available';
  };
  // --- UNKNOWN STOPS ---
  // A hidden stop shows as a silver "?" until the player enters it (or has already been there); then it reveals what it is.
  const travelledTo = (node: AreaMapNode) => node.room !== undefined && Boolean(route && (route.travelledRooms?.[node.battle]?.includes(node.room) ||
    (route.battle === node.battle && route.visited.includes(node.room))));
  const isHiddenStop = (node: AreaMapNode) => {
    const kind = branchSeed && node.id !== specialCurio?.id ? unknownStopKind(node, battles) : undefined;
    return kind !== undefined && !!branchSeed && isUnknownStop(branchSeed, site.name, { id: node.id, kind }) &&
      node !== currentNode && !travelledTo(node) && !['Visited', 'Defeated'].includes(status(node));
  };
  const detailHidden = detailNode !== undefined && isHiddenStop(detailNode);
  const checkpoints = route ? Array.from({ length: route.battle + 1 }, (_, battle) => {
    const fight = encounterNode(nodes, battle, route.approach);
    const visits = battle === route.battle ? route.visited : route.travelledRooms?.[battle] ?? [];
    const stops = visits.flatMap(room => {
      const node = nodes.find(node => (node.kind === 'curio' || node.kind === 'building') && node.battle === battle && node.room === room);
      return node ? [node] : [];
    });
    const guard = battle === route.battle ? clearedGuard ?? (trail?.clearedGuard !== undefined
      ? nodes.find(node => node.kind === 'skirmish' && node.battle === battle && node.room === trail.clearedGuard) : undefined) : undefined;
    // A guard is a travelled stop even if its Curio reward was never opened.
    return [...(fight ? [fight] : []), ...stops, ...(guard ? [guard] : [])];
  }).flat() : [];
  const trailStops = trail?.exited ? [...checkpoints, permanentExit] : checkpoints;
  const activeTrail = graph
    ? routeSoFar(graph.edges.map(edge => ({...edge, target: edge.to})), VILLAGE_ROUTE_ENTRY, trailStops)
    : outdoorLayout ? routeSoFar(outdoorLayout.edges, {x:50,y:93}, trailStops) : undefined;
  // --- REACHABLE STOPS ---
  // Only the first unvisited stop on each road from the player is next; later stops stay faded until then.
  const frontier = routeReach?.next;
  // With every road walked, the doors are what remains.
  const onFrontier = (point: { x: number; y: number }) => !frontier || frontier.has(pointKey(point)) || frontier.size === 0;
  const isReachable = (node: AreaMapNode) => Boolean(interaction) && onFrontier(node) && (status(node) === 'Available' ||
    (door?.kind === 'next' && node === nextEncounter && !lockedPatrol));
  // Village Green keeps its door open: leaving skips the optional stops past the Patrol.
  const doorReachable = Boolean(interaction && door && !lockedPatrol) && (door?.kind !== 'exit' || !outdoorLayout || onFrontier(permanentExit));
  // The destination and its guard share one visit. Winning opens the destination.
  const isCurioStop = (node: AreaMapNode) => node.kind === 'curio' && node.label === 'Curio';
  const isCurioRoute = (node: AreaMapNode) => isCurioStop(node) || (node.kind === 'skirmish' &&
    nodes.some(destination => isCurioStop(destination) && destination.battle === node.battle && destination.room === node.room));
  const closePanels = () => {
    setDetails(undefined); setHelpAnchor(undefined); setDoorAnchor(undefined); setExitAnchor(undefined);
  };
  const showDetail = (node: AreaMapNode, anchor: HTMLButtonElement) => {
    closePanels();
    setSelection(node.id);
    if (node === nextFightAction) {
      setDoorAnchor(doorAnchor ? undefined : anchor);
      return;
    }
    if (classified || node.kind !== 'battle' || village || (onApproach && node.approach !== undefined)) {
      setDetails(details?.id === node.id ? undefined : {id:node.id, anchor});
    }
  };
  const enterArea = (entry: Passage) => {
    closePanels();
    if (site.secretBoss === 'greed') entry.onProceed();
    else setArrival(entry);
  };

  if (arrival) return <AreaArrival site={site} title={heading}
    choices={arrival === 'preview-entry' ? [] : arrival === 'choose-route' ? nodes.flatMap(node => {
      const approach = node.approach;
      return node.kind === 'battle' && approach !== undefined && onApproach
        ? [{ label: 'Begin ' + node.label, onBegin: () => { setArrival(undefined); onApproach(approach); } }] : [];
    }) : [{
      label: arrival.label.startsWith('Start ') ? arrival.label : forwardVillage ? 'Begin Gate Watch' : 'Begin encounter',
      onBegin: () => { setArrival(undefined); arrival.onProceed(); },
    }]}
    onBack={() => setArrival(undefined)} />;
  const exitCleared = clearedThrough !== undefined && clearedThrough >= battles.length - 1;
  const previewExit = !interaction && !onApproach && !passage;
  const endNote = village ? (forwardVillage ? 'The exit opens after you win the final village encounter.' : 'The exit opens after the gate encounter.')
    : 'Win the final encounter to continue to the region map. Roadside curios are optional.';
  if (roomEvent && currentRoom !== undefined && dismissedRoom !== currentRoom) return <RoomEncounter
    mainPathCache={fixedCacheScene}
    building={village && currentNode?.kind === 'building' ? currentRoom : undefined}
    sceneArt={fixedCacheScene ? (CAMPAIGN_REGION_NAMES[region] === 'Gilded Lowlands' ? eventIllustration('vault-cache') ?? mainCacheArt : mainCacheArt) : undefined}
    event={roomEvent} card={roomCard} onChoice={roomEvent.cardOffer && onRoomCardChoice ? take => { onRoomCardChoice(take); if (!(currentRoom === VAULT_CACHE_ROOM && roomEvent.reward) && (!take || (roomEvent.scene !== 'benny-in-the-well' && roomEvent.scene !== 'frostbound-benny'))) setDismissedRoom(currentRoom); } : undefined}
    onContinue={() => setDismissedRoom(currentRoom)} />;

  const mapInfo = (classified || hasForks || onApproach || village) ? <button type="button" className="local-area-help" aria-label="Map information"
    aria-haspopup="dialog" aria-expanded={!!helpAnchor} onClick={event => {
      const anchor = event.currentTarget;
      closePanels(); setHelpAnchor(helpAnchor ? undefined : anchor);
    }}><span aria-hidden="true">i</span></button> : null;
  return <section className="local-area-map prelude-enter" data-terrain={terrain} data-village-forward={!!graph || undefined}
    data-urban-stops={cityScene || undefined} data-atlas-stops={atlasStops || undefined} data-local-region={region || undefined} data-outdoor-forward={!!outdoorLayout || undefined} data-crossing={crossing || undefined} data-gilded-vault={gildedVault || undefined} data-route-focus={interaction ? true : undefined} aria-label={heading + ' area map'}
    onKeyDown={event => { if (onBack && !details && !helpAnchor && !doorAnchor && !exitAnchor && event.key === 'Escape' && !(event.target instanceof Element && event.target.closest('dialog'))) { event.stopPropagation(); onBack(); } }}>
    {mapToolbar ? createPortal(mapInfo, mapToolbar) : <header className="local-area-header">
      {onBack && <button type="button" className="local-area-world-link" aria-label="Back to region" onClick={onBack}>
        <Glyph name="back" /><span>Region map</span>
      </button>}
      <div>{!village && <small>{gildedVault ? 'Vault' : TERRAIN_LABEL[terrain]}</small>}<h1 ref={title} tabIndex={-1}>{heading}</h1></div>
      {mapInfo}
      {!village && <AtlasSettings className="local-area-settings" view={mapHandoff} />}
    </header>}
      {helpAnchor && <ItemInfoPopover anchor={helpAnchor} title="Map information" onDismiss={() => setHelpAnchor(undefined)}>
        <MapNodeLegend />
      </ItemInfoPopover>}
    <div className="local-area-chart" data-tall={streetCity || undefined}>
      <TallBoard screens={screens} focusY={currentNode?.y ?? cityLayout?.rows.approach ?? BOSS_CITY_ROWS.approach}>
      {village && <AtlasCompass />}
      {graph ? <VillagePlan name={locationDisplayName(site.name)} selected={selected} routeEdges={graph.edges} travelled={activeTrail || undefined}
        nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed', visited: status(node) === 'Visited' }))} />
        : gildedVault ? <GildedVaultPlan nodes={nodes} exit={permanentExit} selected={selected} />
          : <MapInk name={locationDisplayName(site.name)} region={region} map={site.map} terrain={terrain} selected={selected ?? (oneWay ? nodes.find(node => node.room !== undefined && node.id !== VAULT_CACHE_ID && status(node) === 'Visited') : undefined)}
            edges={outdoorLayout?.edges} travelled={activeTrail || undefined} exit={permanentExit} screens={screens} cityRows={cityLayout?.rows}
            openPoints={new Set(nodes.filter(isReachable).map(node => node.x + ',' + node.y))} nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed' }))} />}
      {terrain === 'village' && onTownWell && <button type="button" className="town-well-target" title="Wishing Well"
        aria-label="Visit Wishing Well" style={{ top: (graph ? VILLAGE_ROUTE_MARKET.y - 2 : 55) + '%' }} onClick={onTownWell}/>}
      {showPermanentExit && door?.kind !== 'exit' && <button type="button" className="local-area-door-button village-locked-exit"
        aria-haspopup="dialog" aria-expanded={!!exitAnchor} aria-label={exitCleared ? 'Exit, cleared' : previewExit ? 'Exit information' : 'Exit, locked'} style={{ left: permanentExit.x+'%', top: village ? `max(${permanentExit.y}%, 42px)` : permanentExit.y+'%' }}
        onClick={event => { closePanels(); setExitAnchor(exitAnchor ? undefined : event.currentTarget); }}>
        <span className="local-area-door-icon">{exitCleared ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m5 12 5 5L19 7" /></svg> : <img className="map-marker-art" src={lockedDoorArt} alt="" />}</span><span>{exitCleared ? 'Cleared' : 'Exit'}</span>
      </button>}
      {exitAnchor && <ItemInfoPopover anchor={exitAnchor} title={exitCleared ? 'Area cleared' : previewExit ? 'Area exit' : 'Exit locked'} onDismiss={() => setExitAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>{exitCleared ? 'Area cleared' : previewExit ? 'Area exit' : 'Exit locked'}</strong>
          <p>{exitCleared ? 'You cleared the final encounter in this Story run.' : practiceCleared
            ? 'Practice cleared. Practice wins do not unlock Story exits.' : previewExit
              ? 'This is a map preview. ' + endNote : endNote}</p>
        </div>
      </ItemInfoPopover>}
      {graph && door?.kind !== 'enter' && <span className="village-route-terminal" style={{ left: VILLAGE_ROUTE_ENTRY.x+'%', top:VILLAGE_ROUTE_ENTRY.y+'%' }}>Entrance</span>}

      {atlasStops && door?.kind !== 'enter' && !onApproach && <button type="button" className="local-area-door-button local-area-passive-entry"
        style={{ left: '50%', top: '93%' }} aria-label="View entrance" onClick={() => { closePanels(); setArrival('preview-entry'); }}>
        <span className="local-area-door-icon"><img className="map-marker-art" src={openDoorArt} alt="" /></span>
        <span>Entrance</span>
      </button>}
      {doorTrail && <svg className="local-area-ink local-area-door-trail" viewBox={'0 0 800 ' + 420 * screens} preserveAspectRatio="none" aria-hidden="true">
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
      </svg>}
      {!nextFightAction && (door || onApproach) && <button type="button" className="local-area-door-button" data-passage={door?.kind} data-reachable={doorReachable || undefined} data-village-patrol={Boolean(patrolDoor) || undefined} aria-haspopup="dialog"
        aria-label={patrolDoor ? patrolDoor.name + ', ' + patrolDoor.format : 'Door: ' + (doorName ?? (cityScene ? 'Choose a route' : 'Enter area'))} aria-expanded={!!doorAnchor}
        style={{ left: doorPoint.x + '%', top: village && door?.kind === 'exit' ? `max(${doorPoint.y}%, 42px)` : village && patrolDoor ? `max(${doorPoint.y}%, 78px)` : doorPoint.y + '%' }} onClick={event => {
          const anchor = event.currentTarget;
          closePanels();
          if (door?.kind === 'enter') enterArea(door);
          else setDoorAnchor(doorAnchor ? undefined : anchor);
        }}>
        <span className="local-area-door-icon"><img className="map-marker-art" src={door?.kind === 'next' && nextEncounter ? encounterArt(nextEncounter, battles[nextEncounter.battle]) ?? openDoorArt : openDoorArt} alt="" /></span>
        <span>{doorName ?? (cityScene ? 'Choose a route' : 'Enter area')}</span>
      </button>}
      {doorAnchor && <ItemInfoPopover anchor={doorAnchor} title={doorName ?? 'Choose a route'}
        onDismiss={() => setDoorAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>{doorName ?? 'Choose a route'}</strong>
          {patrolDoor && <p><b>{patrolDoor.format} · {patrolDoor.waves} {patrolDoor.waves === 1 ? 'wave' : 'waves'}</b></p>}
          <p>{lockedPatrol ? committedBuilding === undefined ? 'Choose a route through one of the three buildings first.'
            : 'Win the skirmish on your route before starting this fight.'
            : !door ? 'Select either skirmish marker to decide where to enter.'
            : door.kind === 'exit' ? 'This door takes you out of the area and continues your run.'
              : patrolDoor ? 'Defeat every enemy to open the route to the village exit.'
              : door.kind === 'next' ? 'Go straight to the next encounter.'
                : village ? 'Step through the gate to start the Gate Watch encounter.' : 'Step through the door to begin.'}</p>
          {/* The exit door only leaves; the main-path Curio is its own map pin (Sam, 2026-12-06). */}
          {door?.kind === 'exit' && mainCache && status(mainCache) === 'Available' &&
            <small>{cacheIsCurio ? 'Something remains unexplored on this map.' : "There's an unopened card cache on this map."}</small>}
          {door && !lockedPatrol && <Button variant="menuPrimary" onClick={() => { setDoorAnchor(undefined); if (door.kind === 'exit') playDoorFor('Leave area'); door.onProceed(); }}>{patrolDoor ? 'Start fight' : door.label}</Button>}
        </div>
      </ItemInfoPopover>}
      {currentNode && <WraithMapPin x={currentNode.x + (graph && currentNode.kind === 'building' ? currentNode.x > 65 ? -4 : 4 : 0)} y={pinBesideEncounter ? currentNode.y : currentNode.y + (graph ? 5 : 8) / screens} label={currentNode.label} beside={pinBesideEncounter}/>}
      {nodes.filter(node => !village || door?.kind !== 'next' || node !== nextEncounter).map(node => isHiddenStop(node)
        ? <LocalPin key={node.id} node={{ ...node, label: UNKNOWN_STOP_LABEL }} status={status(node)} reachable={isReachable(node)} popup kind="unknown"
          selected={node.id === selection} onClick={anchor => showDetail(node, anchor)} />
        : <LocalPin key={node.id} node={node} status={status(node)} reachable={isReachable(node)} actionLabel={node === cityBossAction ? door?.label : undefined} popup={village || !!onApproach || classified || node.kind !== 'battle'}
        patrol={Boolean(villagePatrolPreview(node, battles[node.battle]))}
        fightArt={encounterArt(node, battles[node.battle])}
        stopArt={cityScene && visitKind(node, battles) === "boss" ? cityBossSprite(battles[node.battle])
          : showsStopLandmark({ nodeKind: node.kind, scene: pinScene, hasCurioDesign: curioArt.has(node.id), usesServiceArt: cityScene && usesServiceArt(node) })
            ? <AreaStopLandmark terrain={terrain} location={site.name} map={site.map} node={node} visit={visitKind(node, battles)} curioDesign={curioArt.get(node.id)} /> : undefined}
        buildingArt={forwardVillage && (node.kind === 'building' || (node.kind === 'curio' && node.fork !== undefined))} selected={node.id === selection}
        {...(classified && { kind: node.kind === 'skirmish' ? 'fight' : pinVisitKind(node,battles) })}
        onClick={anchor => showDetail(node, anchor)} />)}
      {details && detailNode && <ItemInfoPopover key={detailNode.id} anchor={details.anchor} title={detailHidden ? UNKNOWN_STOP_LABEL : detailNode.label} preferAbove={!cityScene}
        onDismiss={() => setDetails(current => current?.id === detailNode.id ? undefined : current)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <header className="local-area-stop-heading">
            <strong>{detailHidden ? UNKNOWN_STOP_LABEL : detailNode.label}</strong>
            {detailIsFight && !detailHidden
              ? <small className="local-area-difficulty" data-difficulty={detailDifficulty.toLowerCase().replaceAll(' ', '-')} aria-label={'Difficulty: ' + detailDifficulty}>{detailDifficulty}</small>
              : <small>{status(detailNode)}</small>}
          </header>
          {status(detailNode) === 'Other route' ? <p>You entered through the other route. This path is closed for this visit.</p>
          : detailHidden ? <p>{UNKNOWN_STOP_CLUE}</p>
          : classified && !detailIsFight && visitKind(detailNode,battles) === 'rest' ? (detailNode.room === 0 || detailNode.room === REGIONAL_INN_ROOM)
            ? <MapStopCopy info="Rest to heal, drink to look for work, explore, or manage your stash." flavor="A crackling hearth and no questions asked." />
            : <p>{detailNode.id.startsWith('boss-rest-') && !bossRestOpensFirst(battles[detailNode.battle])
              ? "Defeat the boss's escorts to reach this " + BOSS_REST_LABEL + ', then face the boss.'
              : 'Rest to recover 33% max HP, explore, or open your stash.'}</p>
          : detailIsFight ? status(detailNode) === 'Defeated' ? <p>All is quiet again.</p>
            : <MapStopCopy
              info={<><span className="local-area-fight-waves">{detailPatrol && detailPatrol.format + ' · '}{detailWaves} {detailWaves === 1 ? 'wave' : 'waves'}{usesOlderWaveCount ? ' in this run' : ''}</span>
                {usesOlderWaveCount && <small className="local-area-new-wave-count">New runs: {newTrialWaves} waves</small>}
                {detailIsBoss ? <>Rest at a {BOSS_REST_LABEL} before the boss.</>
                  : detailTrial === 'siege' && detailWaves === BATTLE_TRIAL_WAVES.siege
                    ? branchSeed?.shortTrials || (branchSeed?.rulesVersion ?? branchSeed?.version ?? 0) >= SIEGE_BALLISTA_FINALE_CONQUEST_VERSION
                      ? 'An Elite leads wave 3. After a regular fight in wave 4, face an Officer and Ballistas.'
                      : 'Face two commanders in wave 4, then break the siege line in the final wave.'
                    : detailTrialPreview?.info ?? (village && detailNode.battle > 0 && !interaction
                    ? 'Clear Gate Watch to unlock this fight.' : 'Defeat every enemy to clear the encounter.')}</>}
              flavor={detailTrialPreview?.flavor ?? (detailIsBoss ? undefined : skirmishClue)} />
          : classified && detailNode.kind === 'building' && (detailNode.room === 1 || detailNode.room === REGIONAL_SMITH_ROOM) ? <MapStopCopy info="Buy Imbues or pay to reforge a card." flavor="The forge never cools, and the smith never asks whose blood is on your blade." />
          : detailNode.label === 'Shop' ? <MapStopCopy info={detailNode.skirmish ? 'Win the skirmish first, then browse the shop.' : 'Browse the shop.'} flavor="You feel the presence of another Sin nearby. You may encounter one here. You wonder why they are roaming the world." />
          : isCurioRoute(detailNode) ? <p>{status(detailNode) === 'Visited' ? 'Nothing stirs here now.' : curioClue}</p>
          : detailNode.kind === 'curio' && detailNode.id !== VAULT_CACHE_ID && !detailNode.destination?.secret
            ? <p>{curioClue}</p>
          : detailNode.destination ? <>
            <p>{detailNode.skirmish ? 'Win one skirmish. ' : ''}{detailNode.destination.heal
              ? 'Recover ' + Math.round(detailNode.destination.heal * 100) + '% max HP.'
              : detailNode.id === VAULT_CACHE_ID ? cacheIsCurio ? curioClue : 'Open this main-path cache after the final fight. It counts toward the Gilded Vault.' : 'Claim a card reward.'}</p>
          </> : detailNode.kind === 'building' && detailNode.label === 'Village Shrine'
            ? <MapStopCopy info="Take a blessing for upcoming fights, or explore past the altar." flavor="Candles gutter before an altar where someone scratched out a name." />
            : <p>{detailNode.kind === 'building'
              ? forwardVillage ? 'Enter to commit to this route. The other buildings will close.' : 'Follow the village road to the door.'
              : status(detailNode) === 'Visited' ? 'You have already explored this spot.' : 'Explore this spot to see what\'s there.'}</p>}
          {!interaction && door?.kind === 'enter' && (!village || (detailNode.kind === 'battle' && detailNode.battle === 0)) && <Button variant="menuPrimary" onClick={() => {
            setDetails(undefined);
            enterArea(door);
          }}>{door.label}</Button>}
          {door && isBossRestEntry(detailNode) && <Button variant="menuPrimary" onClick={() => { setDetails(undefined); playDoorFor('Enter Rest Site'); door.onProceed(); }}>
            Enter Rest Site
          </Button>}
          {interaction && detailNode.room !== undefined && status(detailNode) === 'Available' &&
            <Button variant="menuPrimary" onClick={() => { setDetails(undefined); if (detailNode.room !== CAMPFIRE_ROOM) playDoorFor(detailHidden ? 'Explore' : visitLabel); interaction.onVisit(detailNode.room!); }}>
              {detailHidden ? 'Explore' : visitLabel}
            </Button>}
        </div>
      </ItemInfoPopover>}
      </TallBoard>
      {children && <div className="local-area-action">{children}</div>}
    </div>
  </section>;
}
