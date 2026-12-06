import { locationDisplayName } from '../../lib/locationDisplayName';
import { eventIllustration } from './menu/eventIllustrations';
import { battleTrialClue, sideFightLabel } from '../../../shared/game/battleTrials';
import { CAMPAIGN_REGION_NAMES } from '../../../shared/game/regionBalance';
import { bonusShop, isSharedServiceRoom, regionalService, REGIONAL_INN_ROOM, REGIONAL_SMITH_ROOM } from '../../../shared/game/mapShops';
import { createPortal } from 'react-dom';
import type { AreaTrail } from '../../../shared/game/run';
import type { CardId } from '../../../shared/game/cards';
import { hasSinTheme, useLocalAreaAudio, useSinTheme } from '../../lib/mapAudio';
import { playDoorFor } from '../../lib/gameAudio';
import { Fragment, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { areaMapNodes, areaTerrain, encounterNode, type AreaMapNode, type AreaTerrain } from '../../../shared/game/areaMap';
import { branchMapNodes, type AreaBranchSeed } from '../../../shared/game/areaBranches';
import { withLaneGuards } from '../../../shared/game/laneGuards';
import { spacePins } from '../../../shared/game/pinSpacing';
import { battleTierName, STORY_POLISH_CONQUEST_VERSION, type AreaApproach, type AreaBattle, type AreaSite, type RoomEvent } from '../../../shared/game/conquestAreas';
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
import { curioDesigns, curioSetting } from '../../../shared/game/curioDesign';
import { AreaStopLandmark } from './AreaStopLandmark';
import { AtlasLandmark } from './KingdomAtlas';
import { VillageFacade, villageFacadeKind } from './VillageFacade';
import { CurioLandmark } from './CurioLandmark';
import { AtlasCompass } from './WorldAtlas';
import { AtlasSettings } from './AtlasPlayerControls';
import openDoorArt from '../../assets/ui/map-door-open.svg';
import lockedDoorArt from '../../assets/ui/map-door-locked.svg';
import skirmishArt from '../../assets/ui/map-skirmish.svg';
import battleArt from '../../assets/ui/map-battle.svg';
import grandBattleArt from '../../assets/ui/map-grand-battle.svg';
import siegeArt from '../../assets/ui/map-fight-siege.svg';
import gauntletArt from '../../assets/ui/map-fight-gauntlet.svg';
import challengeArt from '../../assets/ui/map-fight-challenge.svg';
import ambushArt from '../../assets/ui/map-fight-ambush.svg';
import patrolArt from '../../assets/ui/map-fight-patrol.svg';
import { mapBattleIcon, type MapBattleIcon } from './mapBattleIcon';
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
import { outdoorRouteLayout, type OutdoorEdge } from '../../../shared/game/outdoorRouteLayout';
import { mainCacheBehindService, oneWayOutdoorRoutes, outdoorSideRouteClosed, usesForwardOutdoorLayout } from '../../../shared/game/outdoorRoutes';
import { VillagePlan } from './VillagePlan';
import { OutdoorTrailPlan } from './OutdoorTrailPlan';
import { WraithMapPin } from './WraithMapPin';
import { bridgeMapNodes } from '../../../shared/game/bridgeMapGeometry';
import { VILLAGE_ROUTE_ENTRY, VILLAGE_ROUTE_EXIT, VILLAGE_ROUTE_MARKET, villageRouteLayout } from '../../../shared/game/villageRouteMap';
import { RoomEncounter } from './VillageInterior';
import { mainRouteVaultCache, opensFixedMainCache, VAULT_CACHE_ID, VAULT_CACHE_ROOM } from '../../../shared/game/vaultCaches';
import { OUTDOOR_AREA_EXIT, roadsideCurios } from '../../../shared/game/roadsideCurios';
import { BOSS_REST_LABEL, MAP_VISIT_LABELS, MAP_VISITS_CONQUEST_VERSION, storyFightTier, type MapVisitKind } from '../../../shared/game/mapVisits';
import { battleNeedsRest, bossRestOpensFirst, CAMPFIRE_ROOM, sharedRestBattle } from '../../../shared/game/restSites';
import { MapVisitIcon } from './MapVisitIcon';
import { isUnknownStop, UNKNOWN_STOP_CLUE, UNKNOWN_STOP_LABEL, UNKNOWN_STOPS_CONQUEST_VERSION } from '../../../shared/game/unknownStops';
import type { UnknownStopKind } from '../../../shared/constants/unknownStops';
import { routeSoFar } from '../../../shared/game/routeSoFar';
import { nextStops, pointKey } from '../../../shared/game/nextStops';
import { nextFightOpensFromStop } from '../../../shared/game/mapDoors';
import { BLACKSMITH_BOX_NAME } from '../../../shared/game/sinCurios';

type Interaction = { battle: number; approach?: AreaApproach; visited: readonly number[]; travelledRooms?: Readonly<Record<number, readonly number[]>> | undefined; onVisit: (room: number) => void };
type Passage = { label: string; kind: 'enter' | 'next' | 'exit'; onProceed: () => void };
type Props = {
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

const pointLinkId = (a: {x: number; y: number}, b: {x: number; y: number}) => [a.x,a.y,b.x,b.y].join(":");
const nodePoint = (node: { x: number; y: number }) => (node.x * 8) + ' ' + (node.y * 4.2);

/** Keep the map's location art and route geometry separate from visit categories. */
function visitKind(node: AreaMapNode, battles: readonly AreaBattle[]): Exclude<MapVisitKind, 'respite'> {
  if (node.label === 'Shop') return 'shop';
  if (node.id.startsWith('boss-rest-') || node.room === CAMPFIRE_ROOM || node.room === REGIONAL_INN_ROOM || (node.kind === 'building' && node.room === 0)) return 'rest';
  if (node.kind === 'battle' || node.kind === 'skirmish') return node.approach === undefined &&
    node.kind === 'battle' && battleNeedsRest(battles[node.battle]) ? 'boss' : 'fight';
  return node.kind;
}

/** The pin and legend category: the pre-boss rest stop behaves like a Rest Site but shows as a Respite. */
function pinVisitKind(node: AreaMapNode, battles: readonly AreaBattle[]): MapVisitKind {
  return node.id.startsWith('boss-rest-') ? 'respite' : visitKind(node, battles);
}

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
  if (node.room === CAMPFIRE_ROOM || node.id.startsWith('boss-rest-') || node.label === 'Rest Site') return 'rest';
  if (node.kind === 'battle' && /boss|guardian angel|dragon|champion/i.test(node.label)) return 'boss';
  return node.kind === 'battle' || node.kind === 'skirmish' ? 'fight' : 'curio';
}

/** Shorten neighboring rooms on crowded lanes to leave a strip of visible corridor. */
function chamberHalfHeight(node: AreaMapNode, nodes: readonly AreaMapNode[], height: number): number {
  const gaps = nodes.filter(other => other.id !== node.id && Math.abs(other.x - node.x) < 14)
    .map(other => Math.abs(other.y - node.y) * 4.2);
  return Math.max(11, Math.min(height / 2, ...gaps.map(gap => gap / 2 - 3)));
}
/** Draws connected cutaway rooms beneath the unchanged encounter controls. */
function ChamberPlan({ nodes, terrain, region, map, edges, selected, travelled, exit }: {
  nodes: readonly AreaMapNode[]; terrain: AreaTerrain; region: number; map: string;
  edges?: readonly OutdoorEdge[] | undefined; selected?: AreaMapNode | undefined; travelled?: ReadonlySet<string> | undefined; exit: { x: number; y: number };
}) {
  const stoneId = useId();
  const urban = terrain === "city" || terrain === "citadel";
  const entryY = urban ? 99 : 93;
  const chamberHeight = terrain === 'tunnels' ? 46 : 60;
  /** Routes a passage through a right-angle junction. */
  const passage = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    from.y === to.y ? 'M' + nodePoint(from) + ' H' + to.x * 8
      : 'M' + nodePoint(from) + ' V' + (from.y + to.y) * 2.1 + ' H' + to.x * 8 + ' V' + to.y * 4.2;
  const battles = nodes.filter(node => node.kind === 'battle');
  const boss = nodes.find(node => node.id === 'battle-1');
  const branching = nodes.some(node => node.approach !== undefined);
  const sideEntry = branching && nodes.some(node => node.id === 'boss-rest-1');
  const restBefore = (battle: AreaMapNode) => nodes.find(node => node.id === 'boss-rest-' + battle.battle) ?? battle;
  const link = (from: {x: number; y: number}, to: {x: number; y: number}): OutdoorEdge => ({ id: pointLinkId(from,to), path: passage(from,to), target: to });
  const links = branching && boss ? nodes.filter(node => node.approach !== undefined).map(node => {
    const destination = node.kind === 'battle'
      ? nodes.find(candidate => candidate.kind === 'curio' && candidate.approach === node.approach) ?? restBefore(boss) : restBefore(boss);
    return link(node, destination);
  }) : battles.slice(1).map((node, index) => link(battles[index]!, restBefore(node)));
  nodes.filter(node => node.kind !== 'battle' && node.approach === undefined).forEach(node => {
    const battle = node.kind === 'curio' && node.skirmish
      ? nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle)
      : battles.find(candidate => candidate.battle === node.battle);
    if (battle) links.push(link(battle, node));
  });
  if (branching) nodes.filter(node => node.kind === 'battle' && node.approach !== undefined)
    .forEach(node => links.push(link({ x: 50, y: entryY }, node)));
  else if (battles[0]) links.push(link({ x: urban ? battles[0].x : 50, y: entryY }, restBefore(battles[0])));
  const last = battles.at(-1);
  if (last && last.approach === undefined) links.push(link(last, exit));
  return <svg className="local-area-ink local-area-floorplan" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id={stoneId} width="56" height="32" patternUnits="userSpaceOnUse">
      <path className="chamber-masonry" d="M0 0h56m0 16H0m17-16v16m26 0v16"/>
    </pattern></defs>
    {urban && <path d="M0 0h800v420H0Z" fill={'url(#'+stoneId+')'} />}
    <RegionalLocalArt map={map} terrain={terrain}/>
    {(['wall', 'floor', 'guide'] as const).map(layer => <Fragment key={layer}>
      {(edges ?? links).map(edge => {
        const lane = edge.room && nodes.find(node => node.id === edge.room?.id);
        const active = travelled ? travelled.has(edge.id) : selected !== undefined && (urban ? lane !== undefined && lane.room === selected.room && lane.battle === selected.battle
          : edge.target?.x === selected.x && edge.target?.y === selected.y);
        return <g key={edge.id} className="chamber-path" data-edge={edge.id} data-closed={lane?.closed || undefined} data-active={active || undefined}>
          <path className={'local-area-passage-' + layer} d={edge.path} vectorEffect={layer === 'guide' ? 'non-scaling-stroke' : undefined}/>
          {layer === 'guide' && edge.arrow && !lane?.closed && <path className="local-area-route-arrow" d={edge.arrow}/>}
        </g>;
      })}
    </Fragment>)}
    {last && <g className="chamber-exit-arch" transform={'translate(' + nodePoint(exit) + ')'}>
      <path d="M-27 10v-14l9-10h36l9 10v14l-5 4h-44Z"/>
      <path d="M-20 9V-2l6-6h28l6 6v11"/>
    </g>}
    {branching && last && <>
      <path className="local-area-route-arrow" d={`M396 ${(exit.y + 5.5) * 4.2}l4 -4 4 4`}/>
      <path className="local-area-route-arrow" d="M396 410l4 -4 4 4"/>
    </>}
    {nodes.map(node => {
      const role = chamberRole(node);
      const shape = (CHAMBERS_BY_REGION[region] ?? LOWLANDS_CHAMBERS[0])[role];
      const halfHeight = chamberHalfHeight(node, nodes, chamberHeight);
      return <g key={node.id} className="regional-chamber" data-chamber-role={role} data-chamber-region={region}
        data-closed={node.closed || undefined} transform={'translate(' + nodePoint(node) + ')'}>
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
function MapInk({ terrain, nodes, name, selected, edges, travelled, region, map, exit }: {
  terrain: AreaTerrain; nodes: readonly AreaMapNode[]; name: string; selected?: AreaMapNode | undefined;
  edges?: readonly OutdoorEdge[] | undefined;
  travelled?: ReadonlySet<string> | undefined;
  region: number; map: string; exit: { x: number; y: number };
}) {
  if (terrain === 'bridge') return <RiverBridgePlan nodes={nodes} edges={edges} active={selected} travelled={travelled} />;
  if (terrain === 'village') return <VillagePlan nodes={nodes} name={name} selected={selected} />;
  if (terrain === 'road' || terrain === 'woods' || terrain === 'peak') return <OutdoorTrailPlan terrain={terrain} nodes={nodes} selected={selected} edges={edges} travelled={travelled} map={map} />;
  return <>
    <ChamberPlan terrain={terrain} nodes={nodes} region={region} map={map} edges={edges} selected={selected} travelled={travelled} exit={exit} />
    <svg className="local-area-ink" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
      {nodes.filter(node => node.closed).map(node => <g key={node.id} transform={'translate(' + nodePoint(node).replace(' ', ',') + ')'}>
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

const BATTLE_PIN_ART: Record<MapBattleIcon, string> = {
  skirmish: skirmishArt,
  regimental: battleArt,
  grand: grandBattleArt,
  siege: siegeArt,
  gauntlet: gauntletArt,
  challenge: challengeArt,
  ambush: ambushArt,
  patrol: patrolArt,
};

function encounterArt(node: AreaMapNode, battle: AreaBattle | undefined) {
  const icon = mapBattleIcon(node, battle);
  return icon === undefined ? undefined : BATTLE_PIN_ART[icon];
}

/** A map pin shows either the present action or a future point to inspect. */
function LocalPin({ node, status, reachable, selected, diagram, popup, kind, buildingArt, stopArt, fightArt, actionLabel, onClick }: {
  node: AreaMapNode; status: string; reachable?: boolean; selected: boolean; diagram?: boolean; popup?: boolean; kind?: MapVisitKind; buildingArt?: boolean; stopArt?: ReactNode; fightArt?: string | undefined; actionLabel?: string | undefined; onClick: (button: HTMLButtonElement) => void;
}) {
  return <button type="button" className="local-area-pin" data-node-id={node.id} data-building-art={buildingArt || Boolean(stopArt) || undefined} style={{ left: node.x + '%', top: node.label === 'Village Patrol' ? `max(${node.y}%, 78px)` : node.y + '%' }}
    data-village-patrol={node.label === 'Village Patrol' || undefined} data-kind={node.kind} data-visit={kind} data-status={status} data-reachable={reachable || undefined} data-fork={node.fork !== undefined || undefined} aria-disabled={status === 'Closed' || undefined}
    aria-label={actionLabel ?? node.label + ', ' + (kind && MAP_VISIT_LABELS[kind] !== node.label ? MAP_VISIT_LABELS[kind] + ', ' : '') + status + (node.fork !== undefined ? ', choose one path; the other closes' : '')} aria-pressed={selected} aria-haspopup={popup ? 'dialog' : undefined} onClick={event => onClick(event.currentTarget)}>
    {stopArt ?? (buildingArt ? <VillageStopArt node={node} />
      : fightArt ? <span className="local-area-pin-icon" aria-hidden="true"><img className="map-marker-art local-fight-art" src={fightArt} alt="" /></span>
      : kind ? <span className="local-area-pin-icon" aria-hidden="true"><MapVisitIcon kind={kind}/></span>
      : node.kind === 'building' && !diagram ? <AtlasLandmark mark={node.room === 2 ? 'hold' : node.room === 1 ? 'city' : 'village'} />
      : <span className="local-area-pin-icon" aria-hidden="true">
        {node.kind === 'building' ? <Glyph name={node.room === 1 ? 'flame' : node.room === 2 ? 'altar' : 'heart'} />
          : node.kind === 'curio'
          ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M8 7a4 4 0 1 1 6 3.5c-1.3.75-2 1.5-2 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="12" cy="18.3" r="1.4" fill="currentColor" />
          </svg>
          : <Glyph name={node.kind === 'skirmish' || (node.battle === 0 && node.approach !== undefined) || ['Encounter', 'Gate Watch', 'Village Patrol'].includes(node.label) ? 'sword' : 'skull'} />}
      </span>)}
    <span>{actionLabel ?? node.label}</span>
    {status === 'Closed' && <small>Closed</small>}
  </button>;
}


/** Before travel this is an inspection map; after a battle its pins are visitable. */
export function LocalAreaMap({ site, battles, heading = locationDisplayName(site.name), onBack, interaction, branching, onApproach, children, mapHandoff, branchSeed, currentRoom, clearedBranchRoom, passage, roomEvent, roomCard, onRoomCardChoice, mapToolbar, clearedThrough, trail, practiceCleared, restRoom, mapShops, bonusShopRegion, onTownWell, specialCurio }: Props) {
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
  const region = branchSeed ? regionIndexOf(branchSeed.stop) : 0;
  // A sin's lair (Gilded Vault, Heart of the Marsh) plays that sin's theme instead of the area score.
  const inThemedLair = hasSinTheme(site.secretBoss);
  useLocalAreaAudio(site.map, !inThemedLair);
  useSinTheme(site.secretBoss, inThemedLair);
  // v96 city entry routes are named after their trial; the seed matches the one the fight is built from.
  const approachSeed = branchSeed && { dailyKey: branchSeed.dailyKey, stop: branchSeed.stop, version: branchSeed.rulesVersion ?? branchSeed.version ?? 0 };
  const originals = areaMapNodes(site, battles, branching || interaction?.approach !== undefined, approachSeed);
  const classified = (branchSeed?.version ?? 0) >= MAP_VISITS_CONQUEST_VERSION;
  const forwardVillage = terrain === 'village' && battles.some(battle => battle.villageStage === 'patrol');
  const cacheIsCurio = (branchSeed?.version ?? 0) >= STORY_POLISH_CONQUEST_VERSION;
  // Older runs open a fixed Card Cache scene at the main-path Curio; newer runs roll it like any other Curio.
  const fixedCacheScene = opensFixedMainCache(branchSeed, currentRoom);
  const mainCache = branchSeed && mainRouteVaultCache(site, battles, branchSeed.stop, branchSeed.version);
  const branches = branchSeed ? branchMapNodes(originals, site, battles, branchSeed) : originals;
  const restBattle = classified ? sharedRestBattle(site, battles) : undefined;
  const serviceSeed = branchSeed && { ...branchSeed, authoredVillage: true };
  const service = mapShops && serviceSeed ? regionalService(site, battles, serviceSeed) : undefined;
  const route = interaction ?? (trail && {
    battle: trail.battle, approach: trail.approach, visited: trail.rooms[trail.battle] ?? [], travelledRooms: trail.rooms,
  });
  const showSharedRest = restBattle !== undefined && restRoom !== 0 &&
    !(service?.room === REGIONAL_INN_ROOM && service.battle === restBattle) &&
    (terrain !== 'village' || route?.battle === restBattle);
  const extraShop = mapShops && serviceSeed ? bonusShop(site, battles, serviceSeed, bonusShopRegion) : undefined;
  // Rooms taken per encounter, counting a just-won guard, so the middle lane's guard leaves once a side lane is chosen.
  const laneVisits = (battle: number): readonly number[] => !route ? [] : battle !== route.battle ? route.travelledRooms?.[battle] ?? []
    : clearedBranchRoom !== undefined ? [...route.visited, clearedBranchRoom] : route.visited;
  // Every lane gets its guard Skirmish from v85, so each map row has a stop on every lane.
  const generated = withLaneGuards([...branches.map(node => mainCache && node.fork !== undefined && node.destination?.reward && node.kind === 'curio'
    ? { ...node, label:'Side cache' } : node), ...roadsideCurios(site, battles, branchSeed?.version), ...(mainCache ? [mainCache] : []), ...(service ? [service] : []),
    ...(showSharedRest ? [{
      id: 'trail-campfire', label: 'Rest Site', battle: restBattle, kind: 'curio' as const, room: CAMPFIRE_ROOM, x: 50, y: 29,
    }] : [])].map(node => node.kind === 'curio' && extraShop?.battle === node.battle && extraShop.room === node.room
      ? { ...node, label: 'Shop' } : node.kind === 'curio' && (node.fork !== undefined || node.id.startsWith('roadside-'))
      ? { ...node, label: 'Curio' } : node), site, battles, branchSeed, laneVisits);
  const graph = forwardVillage ? villageRouteLayout(generated) : undefined;
  const committedBuilding = interaction?.visited.find(room => room >= 0 && room < 3);
  const requiredBranch = generated.find(node => node.kind === 'curio' && node.fork !== undefined &&
    (committedBuilding === 0 ? node.x < 50 : committedBuilding === 2 && node.x > 50));
  const lockedPatrol = forwardVillage && interaction?.battle === 0 && (committedBuilding === undefined ||
    (requiredBranch !== undefined && !interaction.visited.includes(requiredBranch.room!)));
  const crossing = terrain === 'bridge';
  const gildedVault = site.secretBoss === 'greed';
  const oneWay = oneWayOutdoorRoutes(site, branchSeed?.version);
  const positions = crossing ? bridgeMapNodes(generated)
    : terrain === 'village' ? generated.map(node => node.kind === 'skirmish' ? { ...node, y: 27 }
      : node.kind === 'battle' && node.battle === 1 ? { ...node, x: 62, y: 16 } : node)
    : gildedVault ? generated.map(node => node.kind === 'battle' ? {...node, x:50, y:node.battle === 0 ? 77 : 44 } : node) : generated;
  const approachCity = (terrain === 'city' || terrain === 'citadel') && positions.some(node => node.approach !== undefined);
  const outdoorLayout = usesForwardOutdoorLayout(site)
    ? outdoorRouteLayout(positions, crossing, site.map === 'Old Aqueduct' || site.name === 'Old Aqueduct' ? { cacheX: 41 } : {}) : undefined;
  const upperCurios = positions.filter(node => node.kind === 'curio' && node.battle === 1);
  const upperLanes = upperCurios.length === 1 ? [72] : upperCurios.length === 2 ? [24, 76]
    : upperCurios.length === 3 ? [17, 34, 78] : [13, 31, 69, 87];
  const baseNodes = graph?.nodes ?? outdoorLayout?.nodes ?? (approachCity ? positions.map(node =>
    node.kind === 'curio' && node.battle === 1
      ? { ...node, x: upperLanes[upperCurios.indexOf(node)] ?? node.x, y: 21 }
      : node.id === 'battle-1' ? { ...node, y: 41 }
        : node.kind === 'curio' && node.battle === 0 ? { ...node, y: 59 }
          : node) : positions);
  // Free-placed maps nudge clashing pins apart; laid-out routes already keep their rows clear.
  const spacedNodes = graph || outdoorLayout ? baseNodes : spacePins(baseNodes, [OUTDOOR_AREA_EXIT]);
  const visibleNodes: AreaMapNode[] = specialCurio && interaction ? [...spacedNodes, {
    ...specialCurio, kind: 'curio', battle: interaction.battle, x: 82, y: 44,
  }] : [...spacedNodes];
  const nodes = !classified ? visibleNodes : [...visibleNodes, ...visibleNodes.flatMap((node): AreaMapNode[] =>
    visitKind(node, battles) !== 'boss' ? [] : [{ id: 'boss-rest-' + node.battle, label: BOSS_REST_LABEL, kind: 'building',
      battle: node.battle, x: node.x, y: Math.min(93, node.y + (approachCity ? 18 : 15)) }])];
  const curioArtSetting = curioSetting(site.map, site.kind === 'city' || site.kind === 'capital' || terrain === 'tunnels');
  const curioArt = curioDesigns(JSON.stringify([branchSeed?.dailyKey, branchSeed?.stop, branchSeed?.attempt, site.name, site.map]),
    nodes.filter(node => visitKind(node, battles) === 'curio' && node.id !== VAULT_CACHE_ID && !node.destination?.secret).map(node => node.id),
    curioArtSetting, branchSeed ? region : undefined);
  const selected = nodes.find(node => node.id === selection);
  const detailNode = nodes.find(node => node.id === details?.id);
  const pendingCurio = clearedBranchRoom !== undefined && !interaction?.visited.includes(clearedBranchRoom);
  const routeVisits = pendingCurio && interaction ? [...interaction.visited, clearedBranchRoom] : interaction?.visited ?? [];
  const clearedGuard = interaction && pendingCurio ? nodes.find(node => node.kind === 'skirmish' &&
    node.room === clearedBranchRoom && node.battle === interaction.battle) : undefined;
  const currentNode = interaction ? clearedGuard ?? nodes.find(node => currentRoom !== undefined && (node.kind === 'curio' || node.kind === 'building') && node.room === currentRoom && node.battle === interaction.battle)
    ?? encounterNode(nodes, interaction.battle, interaction.approach) : undefined;
  const pinBesideEncounter = Boolean(graph && (currentNode?.kind === 'battle' || currentNode?.kind === 'skirmish'));
  const waves = selected?.kind === 'battle' ? selected.approach !== undefined ? 1 : battles[selected.battle]?.waves.length : undefined;
  // The visit button's label (and the door it opens) for the stop in the popover.
  const visitLabel = detailNode ? classified && visitKind(detailNode,battles) === 'rest' ? (detailNode.room === REGIONAL_INN_ROOM ? 'Enter Inn' : detailNode.id.startsWith('boss-rest-') ? 'Enter ' + BOSS_REST_LABEL : 'Enter Rest Site') : detailNode.room === REGIONAL_SMITH_ROOM ? 'Enter Blacksmith' : detailNode.kind === 'skirmish' ? 'Start ' + detailNode.label.toLowerCase() : detailNode.skirmish ? forwardVillage ? 'Start ' + sideFightLabel(detailNode.skirmish).toLowerCase() : 'Commit to this route' : detailNode.kind === 'building' ? 'Enter building' : detailNode.label === 'Shop' ? 'Enter Shop' : 'Explore' : 'Explore';
  const tier = selected?.kind === 'battle' && selected.approach !== undefined ? 'Skirmish' : waves ? (classified ? storyFightTier(waves) : battleTierName(waves)) : undefined;
  const hasForks = nodes.some(node => node.fork !== undefined);
  const canStartRoute = !!onApproach && selected?.kind === 'battle' && selected.approach !== undefined;
  const routePassage: Passage | undefined = onApproach && canStartRoute ? {
    label: 'Start skirmish', kind: 'enter', onProceed: () => onApproach(selected.approach!),
  } : undefined;
  const door = passage ?? routePassage;
  const encounter = nodes.find(node => node.kind === 'battle' && node.approach === undefined);
  const skirmishClue = terrain === 'woods' ? 'A twig snaps. A patrol is close.' : terrain === 'bridge' ? 'Boots ring on the far span.'
    : terrain === 'tunnels' ? 'An iron heel scrapes in the dark.' : 'Bootsteps approach. They have not seen you yet.';
  const curioClue = terrain === 'woods' ? 'The undergrowth parts where no trail runs.' : terrain === 'peak' ? 'Something catches the light between the stones.'
    : terrain === 'tunnels' ? 'A faint glimmer cuts through the dark.' : 'Something off the beaten path catches your eye.';
  const nextEncounter = interaction && nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle + 1);
  const village = terrain === 'village';
  const cityScene = (terrain === "city" || terrain === "citadel") && !gildedVault;
  const atlasStops = !village && !cityScene;
  const usesServiceArt = (node: AreaMapNode) => visitKind(node, battles) === 'shop' || /\b(inn|blacksmith)\b/i.test(node.label);
  const showPermanentExit = nodes.some(node => node.kind === 'battle') || village;
  const permanentExit = graph ? VILLAGE_ROUTE_EXIT : OUTDOOR_AREA_EXIT;
  const cityBossAction = approachCity && cityScene && door?.kind === 'next' && nextEncounter &&
    visitKind(nextEncounter, battles) === 'boss' ? nextEncounter : undefined;
  // Outside villages the next fight is entered from its own map stop, not from a separate door beside it.
  const nextFightAction = cityBossAction ?? (nextEncounter && nextFightOpensFromStop(terrain, door?.kind, true) ? nextEncounter : undefined);
  const doorPoint = village ? door?.kind === 'exit' ? permanentExit : door?.kind === 'next' && nextEncounter ? nextEncounter : VILLAGE_ROUTE_ENTRY
    : door?.kind === 'exit' ? showPermanentExit ? permanentExit : { x: 50, y: 10 }
    : door?.kind === 'next' && nextEncounter ? { x: nextEncounter.x > 68 ? nextEncounter.x - 13 : nextEncounter.x + 13, y: nextEncounter.y }
      : { x: 50, y: 93 };
  const doorStart = door?.kind === 'next' ? nextEncounter : routePassage ? selected : encounter;
  const doorTrail = !nextFightAction && !village && doorStart && door && (door.kind === 'next' || (cityScene && door.kind === 'enter')) ? 'M' + nodePoint(doorStart) + ' Q' + nodePoint({ x: doorPoint.x, y: doorStart.y }) + ' ' + nodePoint(doorPoint)
      : undefined;
  // --- BOSS REST SITE ---
  // The boss's Rest Site has no room of its own: facing a single-wave boss opens it first, so it shares the boss door.
  const isBossRestEntry = (node: AreaMapNode) => node.id.startsWith('boss-rest-') && door?.kind === 'next' && !lockedPatrol &&
    nextEncounter?.battle === node.battle && bossRestOpensFirst(battles[node.battle]);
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
  const showsUnknownStops = (branchSeed?.rulesVersion ?? branchSeed?.version ?? 0) >= UNKNOWN_STOPS_CONQUEST_VERSION;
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
  const passed = (node: AreaMapNode) => ['Visited', 'Defeated', 'Passed'].includes(status(node));
  const frontier = interaction && currentNode && outdoorLayout ? nextStops(outdoorLayout.edges,
    [{ x: 50, y: 93 }, currentNode, ...nodes.filter(passed)],
    [...nodes.filter(node => node !== currentNode && !passed(node)), permanentExit],
    nodes.filter(node => node !== currentNode && status(node) === 'Available')) : undefined;
  // With every road walked, the doors are what remains.
  const onFrontier = (point: { x: number; y: number }) => !frontier || frontier.has(pointKey(point)) || frontier.size === 0;
  const isReachable = (node: AreaMapNode) => Boolean(interaction) && onFrontier(node) && (status(node) === 'Available' ||
    (door?.kind === 'next' && node === nextEncounter && !lockedPatrol));
  const doorReachable = Boolean(interaction && door && !lockedPatrol) && (door?.kind !== 'exit' || onFrontier(permanentExit));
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
      label: arrival.label === 'Start skirmish' ? 'Start skirmish' : forwardVillage ? 'Begin Gate Watch' : 'Begin encounter',
      onBegin: () => { setArrival(undefined); arrival.onProceed(); },
    }]}
    onBack={() => setArrival(undefined)} />;
  const exitCleared = clearedThrough !== undefined && clearedThrough >= battles.length - 1;
  const previewExit = !interaction && !onApproach && !passage;
  const endNote = village ? (forwardVillage ? 'The exit opens after you defeat the Village Patrol.' : 'The exit opens after the gate encounter.')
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
        <div className="item-info-popover-copy local-area-popover-content">
          <div className="map-visit-legend">
            {(Object.keys(MAP_VISIT_LABELS) as MapVisitKind[]).filter(kind => kind !== 'unknown' || showsUnknownStops).map(kind =>
              <span key={kind}><MapVisitIcon kind={kind}/><strong>{MAP_VISIT_LABELS[kind]}</strong></span>)}
          </div>
        </div>
      </ItemInfoPopover>}
    <div className="local-area-chart">
      {village && <AtlasCompass />}
      {graph ? <VillagePlan name={locationDisplayName(site.name)} selected={selected} routeEdges={graph.edges} travelled={activeTrail || undefined}
        nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed', visited: status(node) === 'Visited' }))} />
        : gildedVault ? <GildedVaultPlan nodes={nodes} exit={permanentExit} selected={selected} />
          : <MapInk name={locationDisplayName(site.name)} region={region} map={site.map} terrain={terrain} selected={selected ?? (oneWay ? nodes.find(node => node.room !== undefined && node.id !== VAULT_CACHE_ID && status(node) === 'Visited') : undefined)}
            edges={outdoorLayout?.edges} travelled={activeTrail || undefined} exit={permanentExit} nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed' }))} />}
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
      {doorTrail && <svg className="local-area-ink local-area-door-trail" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
      </svg>}
      {!nextFightAction && (door || onApproach) && <button type="button" className="local-area-door-button" data-passage={door?.kind} data-reachable={doorReachable || undefined} data-village-patrol={door?.kind === 'next' && nextEncounter?.label === 'Village Patrol' || undefined} aria-haspopup="dialog"
        aria-label={'Door: ' + (door?.label ?? (cityScene ? 'Choose a route' : 'Enter area'))} aria-expanded={!!doorAnchor}
        style={{ left: doorPoint.x + '%', top: village && door?.kind === 'exit' ? `max(${doorPoint.y}%, 42px)` : village && door?.kind === 'next' && nextEncounter?.label === 'Village Patrol' ? `max(${doorPoint.y}%, 78px)` : doorPoint.y + '%' }} onClick={event => {
          const anchor = event.currentTarget;
          closePanels();
          if (door?.kind === 'enter') enterArea(door);
          else setDoorAnchor(doorAnchor ? undefined : anchor);
        }}>
        <span className="local-area-door-icon"><img className="map-marker-art" src={door?.kind === 'next' && nextEncounter ? encounterArt(nextEncounter, battles[nextEncounter.battle]) ?? openDoorArt : openDoorArt} alt="" /></span>
        <span>{door?.label ?? (cityScene ? 'Choose a route' : 'Enter area')}</span>
      </button>}
      {doorAnchor && <ItemInfoPopover anchor={doorAnchor} title={door?.label ?? 'Choose a route'}
        onDismiss={() => setDoorAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>{door?.label ?? 'Choose a route'}</strong>
          <p>{lockedPatrol ? committedBuilding === undefined ? 'Choose a route through one of the three buildings first.'
            : 'Win the skirmish on your route before facing the Village Patrol.'
            : !door ? 'Select either skirmish marker to decide where to enter.'
            : door.kind === 'exit' ? 'This door takes you out of the area and continues your run.'
              : door.kind === 'next' ? 'Go straight to the next encounter.'
                : village ? 'Step through the gate to start the Gate Watch encounter.' : 'Step through the door to begin.'}</p>
          {/* The exit door only leaves; the main-path Curio is its own map pin (Sam, 2026-12-06). */}
          {door?.kind === 'exit' && mainCache && status(mainCache) === 'Available' &&
            <small>{cacheIsCurio ? 'Something remains unexplored on this map.' : "There's an unopened card cache on this map."}</small>}
          {door && !lockedPatrol && <Button variant="menuPrimary" onClick={() => { setDoorAnchor(undefined); if (door.kind === 'exit') playDoorFor('Leave area'); door.onProceed(); }}>{door.label}</Button>}
        </div>
      </ItemInfoPopover>}
      {currentNode && <WraithMapPin x={currentNode.x + (graph && currentNode.kind === 'building' ? currentNode.x > 65 ? -4 : 4 : 0)} y={pinBesideEncounter ? currentNode.y : currentNode.y + (graph ? 5 : 8)} label={currentNode.label} beside={pinBesideEncounter}/>}
      {nodes.filter(node => !village || door?.kind !== 'next' || node !== nextEncounter).map(node => isHiddenStop(node)
        ? <LocalPin key={node.id} node={{ ...node, label: UNKNOWN_STOP_LABEL }} status={status(node)} reachable={isReachable(node)} popup kind="unknown"
          selected={node.id === selection} onClick={anchor => showDetail(node, anchor)} />
        : <LocalPin key={node.id} node={node} status={status(node)} reachable={isReachable(node)} actionLabel={node === cityBossAction ? door?.label : undefined} popup={village || !!onApproach || classified || node.kind !== 'battle'}
        fightArt={encounterArt(node, battles[node.battle])}
        stopArt={cityScene && visitKind(node, battles) === "boss" ? cityBossSprite(battles[node.battle])
          : (curioArt.has(node.id) || atlasStops && (node.kind === "building" || node.kind === "curio" && (curioArtSetting === 'outdoor' || visitKind(node, battles) !== 'curio')) || cityScene && usesServiceArt(node) || village && node.kind === "curio" && (usesServiceArt(node) || visitKind(node, battles) === "rest"))
            ? <AreaStopLandmark terrain={terrain} location={site.name} map={site.map} node={node} visit={visitKind(node, battles)} curioDesign={curioArt.get(node.id)} /> : undefined}
        buildingArt={forwardVillage && (node.kind === 'building' || (node.kind === 'curio' && node.fork !== undefined))} selected={node.id === selection}
        {...(classified && { kind:pinVisitKind(node,battles) })}
        onClick={anchor => showDetail(node, anchor)} />)}
      {details && detailNode && <ItemInfoPopover key={detailNode.id} anchor={details.anchor} title={detailHidden ? UNKNOWN_STOP_LABEL : detailNode.label} preferAbove={!cityScene}
        onDismiss={() => setDetails(current => current?.id === detailNode.id ? undefined : current)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <header className="local-area-stop-heading">
            <strong>{detailHidden ? UNKNOWN_STOP_LABEL : detailNode.label}</strong>
            <small>{status(detailNode)}</small>
          </header>
          {status(detailNode) === 'Other route' ? <p>You entered through the other route. This path is closed for this visit.</p>
          : detailHidden ? <p>{UNKNOWN_STOP_CLUE}</p>
          : classified && visitKind(detailNode,battles) === 'rest' ? <p>{(detailNode.room === 0 || detailNode.room === REGIONAL_INN_ROOM) ? 'Rest to recover 50% max HP, explore, or open your stash.'
            : detailNode.id.startsWith('boss-rest-') && !bossRestOpensFirst(battles[detailNode.battle]) ? 'Defeat the boss’s escorts to reach this ' + BOSS_REST_LABEL + ', then face the boss.'
            : 'Rest to recover 33% max HP, explore, or open your stash.'}</p>
          : classified && visitKind(detailNode,battles) === 'boss' ? <p>Boss Fight. You will get a {BOSS_REST_LABEL} before you face the boss.</p>
          : classified && detailNode.kind === 'building' && (detailNode.room === 1 || detailNode.room === REGIONAL_SMITH_ROOM) ? <p>Buy Imbue cards or an {BLACKSMITH_BOX_NAME}.</p>
          : detailNode.label === 'Shop' ? <p>{detailNode.skirmish ? 'Win the ' + sideFightLabel(detailNode.skirmish).toLowerCase() + ' first. ' : ''}You feel the presence of another Sin nearby. You may encounter one here. You wonder why they are roaming the world.</p>
          : isCurioRoute(detailNode) || detailNode.kind === 'skirmish' || detailNode.approach !== undefined
            ? <p>{detailNode.kind === 'skirmish' || detailNode.approach !== undefined
              ? status(detailNode) === 'Defeated' ? 'All is quiet again.' : detailNode.skirmish?.trial ? battleTrialClue(detailNode.skirmish.trial)
                : detailNode.skirmish?.openingGuard === 'patrol' ? 'A lone guard watches the route.'
                : detailNode.skirmish?.openingGuard === 'ambush' ? 'A rogue waits in cover behind a guard.' : skirmishClue
              : status(detailNode) === 'Visited' ? 'Nothing stirs here now.' : curioClue}</p>
          : detailNode.kind === 'curio' && detailNode.id !== VAULT_CACHE_ID && !detailNode.destination?.secret
            ? <p>{curioClue}</p>
          : detailNode.kind === 'battle' ? <p>{tier ?? 'Skirmish'}{waves ? ' · ' + waves + (waves === 1 ? ' wave' : ' waves') : ''}{village && detailNode.battle > 0 && !interaction ? '. Clear Gate Watch to unlock this fight.' : ''}</p>
          : detailNode.destination ? <>
            <p>{detailNode.skirmish ? 'Win the ' + sideFightLabel(detailNode.skirmish).toLowerCase() + '. ' : ''}{detailNode.destination.heal
              ? 'Recover ' + Math.round(detailNode.destination.heal * 100) + '% max HP.'
              : detailNode.id === VAULT_CACHE_ID ? cacheIsCurio ? curioClue : 'Open this main-path cache after the final fight. It counts toward the Gilded Vault.' : 'Claim a card reward.'}</p>
          </> : <p>{detailNode.kind === 'building'
            ? forwardVillage ? 'Enter to commit to this route. The other buildings will close.' : 'Follow the village road to the door.'
            : status(detailNode) === 'Visited' ? 'You have already explored this spot.' : 'Explore this spot to see what’s there.'}</p>}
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
      {children && <div className="local-area-action">{children}</div>}
    </div>
  </section>;
}
