import { createPortal } from 'react-dom';
import type { CardId } from '../../../shared/game/cards';
import { useAtlasAmbience } from '../../lib/mapAudio';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { areaMapNodes, areaTerrain, type AreaMapNode, type AreaTerrain } from '../../../shared/game/areaMap';
import { branchMapNodes, type AreaBranchSeed } from '../../../shared/game/areaBranches';
import { battleTierName, type AreaApproach, type AreaBattle, type AreaSite, type RoomEvent } from '../../../shared/game/conquestAreas';
import { Button } from '../ui/Button';
import { Glyph } from '../ui/Glyph';
import { ItemInfoPopover } from '../ui/ItemInfoPopover';
import { AtlasLandmark } from './KingdomAtlas';
import { AtlasSettings } from './AtlasPlayerControls';
import type { MapHandoff } from '../../lib/mapExpansion';
import './localAreaMap.css';
import './villageRouteLines.css';
import './regionalLocalMap.css';
import { RegionalLocalArt } from './RegionalLocalArt';
import { regionIndexOf } from '../../../shared/game/kingdom';
import { RiverBridgePlan } from './RiverBridgePlan';
import { GildedVaultPlan } from './GildedVaultPlan';
import { outdoorRouteLayout, type OutdoorEdge } from './outdoorRouteLayout';
import { oneWayOutdoorRoutes, outdoorSideRouteClosed } from '../../../shared/game/outdoorRoutes';
import { VillagePlan } from './VillagePlan';
import { OutdoorTrailPlan } from './OutdoorTrailPlan';
import { WraithMapPin } from './WraithMapPin';
import { bridgeMapNodes } from '../../../shared/game/bridgeMapGeometry';
import { VILLAGE_ROUTE_ENTRY, VILLAGE_ROUTE_EXIT, VILLAGE_ROUTE_MARKET, villageRouteLayout } from '../../../shared/game/villageRouteMap';
import { RoomEncounter } from './VillageInterior';
import { mainRouteVaultCache, VAULT_CACHE_ID } from '../../../shared/game/vaultCaches';
import { OUTDOOR_AREA_EXIT, roadsideCurios } from '../../../shared/game/roadsideCurios';
import { MAP_VISIT_LABELS, MAP_VISITS_CONQUEST_VERSION, storyFightTier, type MapVisitKind } from '../../../shared/game/mapVisits';
import { battleNeedsRest, CAMPFIRE_ROOM, outdoorCampfireAvailable } from '../../../shared/game/restSites';
import { MapVisitIcon } from './MapVisitIcon';
import { BLACKSMITH_BOX_NAME } from '../../../shared/game/sinCurios';

type Interaction = { battle: number; approach?: AreaApproach; visited: readonly number[]; onVisit: (room: number) => void };
type Passage = { label: string; kind: 'enter' | 'next' | 'exit'; onProceed: () => void };
type Props = {
  passage?: Passage;
  clearedThrough?: number | undefined;
  practiceCleared?: boolean;
  mapToolbar?: HTMLElement | null | undefined;
  roomEvent?: (RoomEvent & {result?:string;cardOffer?:CardId}) | undefined;
  roomCard?: CardId | undefined;
  onRoomCardChoice?: ((take:boolean)=>void) | undefined;
  site: AreaSite; battles: readonly AreaBattle[]; heading?: string;
  branchSeed?: AreaBranchSeed;
  currentRoom?: number | undefined;
  onBack?: () => void; interaction?: Interaction; branching?: boolean; onApproach?: (approach: AreaApproach) => void; children?: ReactNode; mapHandoff?: MapHandoff;
};

const TERRAIN_LABEL: Record<AreaTerrain, string> = {
  road: 'Road', village: 'Village', city: 'City', citadel: 'Citadel', tunnels: 'Depths',
  bridge: 'Crossing', woods: 'Woodland', peak: 'Highlands',
};

const TERRAIN_ART: Record<AreaTerrain, string> = {
  road: 'M2 14q61 26 148-4M650 65q60-27 148-4M0 295q104-43 196 5M592 284q106-40 208 2M0 374q156-49 214 12M641 351q75-32 159-16',
  village: 'M205 202h390v127H205ZM328 202v-79m143 79v-79M362 330v66m76-66v66M205 241H89m506 0h110',
  city: 'M123 56H677V391H123ZM123 144h554M123 316h554M302 56v335m196-335v335',
  citadel: 'M141 17H659V389H141ZM245 39H555V238H245ZM141 281h518M303 281v109m194-109v109',
  tunnels: 'M40 71 103 33 273 44 308 101 498 126 696 61 766 123 728 218 585 259 574 345 461 383 245 394 117 335 57 198Z',
  bridge: 'M0 132q200-52 400 0t400 0M0 167q200-52 400 0t400 0M0 279q200-52 400 0t400 0M0 314q200-52 400 0t400 0',
  woods: 'M7 228Q168-6 350 42T795 80M6 302Q202 459 433 380T799 324M0 185q134-115 208-103m329 261q149-99 263-80',
  peak: 'M2 342 146 128 216 196 339 42 471 243 572 91 798 345M0 383 124 252 182 315 303 194 370 287 467 248 544 317 632 211 799 393',
};

const nodePoint = (node: { x: number; y: number }) => (node.x * 8) + ' ' + (node.y * 4.2);

/** Keep the map's location art and route geometry separate from visit categories. */
function visitKind(node: AreaMapNode, battles: readonly AreaBattle[]): MapVisitKind {
  if (node.id.startsWith('boss-rest-') || node.room === CAMPFIRE_ROOM || (node.kind === 'building' && node.room === 0)) return 'rest';
  if (node.kind === 'battle' || node.kind === 'skirmish') return node.approach === undefined &&
    node.kind === 'battle' && battleNeedsRest(battles[node.battle]) ? 'boss' : 'fight';
  return node.kind;
}

// --- CHAMBER PLAN ---
/** Draws connected cutaway rooms beneath the unchanged encounter controls. */
function ChamberPlan({ nodes, terrain, region, map, edges, selected }: {
  nodes: readonly AreaMapNode[]; terrain: AreaTerrain; region: number; map: string;
  edges?: readonly OutdoorEdge[] | undefined; selected?: AreaMapNode | undefined;
}) {
  const stoneId = useId();
  const chamberWidth = 112;
  const chamberHeight = 66;
  /** Routes a passage through a right-angle junction. */
  const passage = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    'M' + nodePoint(from) + ' V' + (from.y + to.y) * 2.1 + ' H' + to.x * 8 + ' V' + to.y * 4.2;
  const battles = nodes.filter(node => node.kind === 'battle');
  const boss = nodes.find(node => node.id === 'battle-1');
  const branching = nodes.some(node => node.approach !== undefined);
  const restBefore = (battle: AreaMapNode) => nodes.find(node => node.id === 'boss-rest-' + battle.battle) ?? battle;
  const links = branching && boss ? nodes.filter(node => node.approach !== undefined).map(node => {
    const destination = node.kind === 'battle'
      ? nodes.find(candidate => candidate.kind === 'curio' && candidate.approach === node.approach) ?? restBefore(boss) : restBefore(boss);
    return passage(node, destination);
  }) : battles.slice(1).map((node, index) => passage(battles[index]!, restBefore(node)));
  nodes.filter(node => node.kind !== 'battle' && node.approach === undefined).forEach(node => {
    const battle = node.kind === 'curio' && node.skirmish
      ? nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle)
      : battles.find(candidate => candidate.battle === node.battle);
    if (battle) links.push(passage(battle, node));
  });
  if (branching) nodes.filter(node => node.kind === 'battle' && node.approach !== undefined)
    .forEach(node => links.push(passage({ x: 50, y: 99 }, node)));
  else if (battles[0]) links.push(passage({ x: battles[0].x, y: 99 }, restBefore(battles[0])));
  const last = battles.at(-1);
  if (last && last.approach === undefined) links.push(passage(last, OUTDOOR_AREA_EXIT));
  return <svg className="local-area-ink local-area-floorplan" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id={stoneId} width="56" height="32" patternUnits="userSpaceOnUse">
      <path className="chamber-masonry" d="M0 0h56m0 16H0m17-16v16m26 0v16"/>
    </pattern></defs>
    <path d="M0 0h800v420H0Z" fill={'url(#'+stoneId+')'} />
    <path className="local-area-terrain" d={TERRAIN_ART[terrain]} />
    <RegionalLocalArt region={region} map={map} terrain={terrain}/>
    {(edges ?? links.map((path,index): OutdoorEdge => ({id:'passage-'+index,path}))).map(edge => {
      const lane = edge.room && nodes.find(node => node.id === edge.room?.id);
      const active = lane !== undefined && selected !== undefined && lane.room === selected.room && lane.battle === selected.battle;
      return <g key={edge.id} className="chamber-path" data-edge={edge.id} data-closed={lane?.closed || undefined} data-active={active || undefined}>
        <path className="local-area-passage-wall" d={edge.path}/>
        <path className="local-area-passage-floor" d={edge.path}/>
        <path className="local-area-passage-guide" d={edge.path} vectorEffect="non-scaling-stroke"/>
      </g>;
    })}
    {last && <g className="chamber-exit-arch" transform={'translate(' + nodePoint(OUTDOOR_AREA_EXIT) + ')'}>
      <path d="M-27 10v-14l9-10h36l9 10v14l-5 4h-44Z"/>
      <path d="M-20 9V-2l6-6h28l6 6v11"/>
    </g>}
    {nodes.map(node => <g key={node.id} transform={'translate(' + node.x * 8 + ' ' + node.y * 4.2 + ')'}>
      <rect className="local-area-chamber" x={-chamberWidth / 2} y={-chamberHeight / 2} width={chamberWidth} height={chamberHeight}
        rx={terrain === 'tunnels' ? 22 : node.kind === 'battle' ? 10 : 2} />
      <path className="local-area-room-detail" d={node.kind === 'battle'
        ? 'M-43-20h9v9h-9ZM34-20h9v9h-9ZM-43 12h9v9h-9ZM34 12h9v9h-9Z'
        : 'M-44-22h22v8h-22ZM26-22h16v8H26ZM-43 18h18m7 0h18m7 0h18'} />
      <path className="local-area-door" d="M-9 33h18M-9-33H9" />
      <path className="local-area-room-detail" d="M-11 29v8m22-8v8M-11-37v8m22-8v8" />
    </g>)}
  </svg>;
}

/** Map art follows the terrain without moving any of the encounter controls. */
function MapInk({ terrain, nodes, name, selected, edges, region, map }: {
  terrain: AreaTerrain; nodes: readonly AreaMapNode[]; name: string; selected?: AreaMapNode | undefined;
  edges?: readonly OutdoorEdge[] | undefined;
  region: number; map: string;
}) {
  if (terrain === 'bridge') return <RiverBridgePlan nodes={nodes} edges={edges} active={selected} region={region} map={map} />;
  if (terrain === 'village') return <VillagePlan nodes={nodes} name={name} selected={selected} />;
  if (terrain === 'road' || terrain === 'woods' || terrain === 'peak') return <OutdoorTrailPlan terrain={terrain} nodes={nodes} selected={selected} edges={edges} region={region} map={map} />;
  return <>
    <ChamberPlan terrain={terrain} nodes={nodes} region={region} map={map} edges={edges} selected={selected} />
    <svg className="local-area-ink" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
      {nodes.filter(node => node.closed).map(node => <g key={node.id} transform={'translate(' + nodePoint(node).replace(' ', ',') + ')'}>
        <path className="local-area-shut-door" d="M-12-33h24m-21-6 18 12m0-12-18 12" />
      </g>)}
    </svg>
  </>;
}

/** A map pin shows either the present action or a future point to inspect. */
function LocalPin({ node, status, selected, diagram, popup, kind, onClick }: {
  node: AreaMapNode; status: string; selected: boolean; diagram?: boolean; popup?: boolean; kind?: MapVisitKind; onClick: (button: HTMLButtonElement) => void;
}) {
  return <button type="button" className="local-area-pin" data-node-id={node.id} style={{ left: node.x + '%', top: node.y + '%' }}
    data-kind={node.kind} data-visit={kind} data-status={status} data-fork={node.fork !== undefined || undefined} aria-disabled={status === 'Closed' || undefined}
    aria-label={node.label + ', ' + (kind ? MAP_VISIT_LABELS[kind] + ', ' : '') + status + (node.fork !== undefined ? ', choose one path; the other closes' : '')} aria-pressed={selected} aria-haspopup={popup || kind || node.kind !== 'battle' ? 'dialog' : undefined} onClick={event => onClick(event.currentTarget)}>
    {kind ? <span className="local-area-pin-icon" aria-hidden="true"><MapVisitIcon kind={kind}/></span>
      : node.kind === 'building' && !diagram ? <AtlasLandmark mark={node.room === 2 ? 'hold' : node.room === 1 ? 'city' : 'village'} />
      : <span className="local-area-pin-icon" aria-hidden="true">
        {node.kind === 'building' ? <Glyph name={node.room === 1 ? 'flame' : node.room === 2 ? 'altar' : 'heart'} />
          : node.kind === 'curio'
          ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M8 7a4 4 0 1 1 6 3.5c-1.3.75-2 1.5-2 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="12" cy="18.3" r="1.4" fill="currentColor" />
          </svg>
          : <Glyph name={node.kind === 'skirmish' || (node.battle === 0 && node.approach !== undefined) || ['Encounter', 'Gate Watch', 'Village Patrol'].includes(node.label) ? 'sword' : 'skull'} />}
      </span>}
    <span>{node.label}</span>
    {status === 'Closed' && <small>Closed</small>}
  </button>;
}

/** Before travel this is an inspection map; after a battle its pins are visitable. */
export function LocalAreaMap({ site, battles, heading = site.name, onBack, interaction, branching, onApproach, children, mapHandoff, branchSeed, currentRoom, passage, roomEvent, roomCard, onRoomCardChoice, mapToolbar, clearedThrough, practiceCleared }: Props) {
  const [selection, setSelection] = useState<string>();
  const [dismissedRoom, setDismissedRoom] = useState<number>();
  const [details, setDetails] = useState<{ id: string; anchor: HTMLButtonElement }>();
  const [helpAnchor, setHelpAnchor] = useState<HTMLButtonElement>();
  const [doorAnchor, setDoorAnchor] = useState<HTMLButtonElement>();
  const [marketAnchor, setMarketAnchor] = useState<HTMLButtonElement>();
  const [exitAnchor, setExitAnchor] = useState<HTMLButtonElement>();
  const chart = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [heading]);
  const terrain = areaTerrain(site);
  const region = branchSeed ? regionIndexOf(branchSeed.stop) : 0;
  useAtlasAmbience(site.map);
  const originals = areaMapNodes(site, battles, branching || interaction?.approach !== undefined);
  const classified = (branchSeed?.version ?? 0) >= MAP_VISITS_CONQUEST_VERSION;
  const mainCache = branchSeed && mainRouteVaultCache(site, battles, branchSeed.stop, branchSeed.version);
  const branches = branchSeed ? branchMapNodes(originals, site, battles, branchSeed) : originals;
  const generated = [...branches.map(node => mainCache && node.fork !== undefined && node.destination?.reward && node.kind === 'curio'
    ? { ...node, label:'Side cache' } : node), ...roadsideCurios(site, battles, branchSeed?.version), ...(mainCache ? [mainCache] : []),
    ...(classified && outdoorCampfireAvailable(site, battles, battles.length - 1) ? [{
      id: 'trail-campfire', label: 'Campfire', battle: battles.length - 1, kind: 'curio' as const, room: CAMPFIRE_ROOM, x: 50, y: 29,
    }] : [])].map(node => classified && node.kind === 'curio' && (node.fork !== undefined || node.id.startsWith('roadside-'))
      ? { ...node, label: 'Curio' } : node);
  const forwardVillage = battles.some(battle => battle.villageStage === 'patrol');
  const graph = terrain === 'village' && forwardVillage ? villageRouteLayout(generated) : undefined;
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
  const ordinaryChamber = !site.cityBoss && !site.secretBoss && terrain !== 'village' && (site.kind === 'depths' || site.kind === 'city');
  const outdoorLayout = !gildedVault && (crossing || ordinaryChamber || ((terrain === 'road' || terrain === 'woods' || terrain === 'peak') && site.kind === 'field'))
    ? outdoorRouteLayout(positions, crossing) : undefined;
  const baseNodes = graph?.nodes ?? outdoorLayout?.nodes ?? positions;
  const nodes = !classified ? baseNodes : [...baseNodes, ...baseNodes.flatMap((node): AreaMapNode[] =>
    visitKind(node, battles) !== 'boss' ? [] : [{ id: 'boss-rest-' + node.battle, label: 'Rest Site', kind: 'building',
      battle: node.battle, x: node.x, y: Math.min(93, node.y + 15) }])];
  const selected = nodes.find(node => node.id === selection);
  const detailNode = nodes.find(node => node.id === details?.id);
  const currentNode = interaction ? nodes.find(node => currentRoom !== undefined && (node.kind === 'curio' || node.kind === 'building') && node.room === currentRoom && node.battle === interaction.battle)
    ?? nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle) : undefined;
  const waves = selected?.kind === 'battle' ? selected.approach !== undefined ? 1 : battles[selected.battle]?.waves.length : undefined;
  const tier = selected?.kind === 'battle' && selected.approach !== undefined ? 'Skirmish' : waves ? (classified ? storyFightTier(waves) : battleTierName(waves)) : undefined;
  const hasForks = nodes.some(node => node.fork !== undefined);
  const canStartRoute = !!onApproach && selected?.kind === 'battle' && selected.approach !== undefined;
  const routePassage: Passage | undefined = onApproach && canStartRoute ? {
    label: 'Start skirmish', kind: 'enter', onProceed: () => onApproach(selected.approach!),
  } : undefined;
  const door = passage ?? routePassage;
  const encounter = nodes.find(node => node.kind === 'battle' && node.approach === undefined);
  const nextEncounter = interaction && nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle + 1);
  const village = terrain === 'village';
  const showPermanentExit = nodes.some(node => node.kind === 'battle') || village;
  const permanentExit = graph ? VILLAGE_ROUTE_EXIT : OUTDOOR_AREA_EXIT;
  const doorPoint = village ? door?.kind === 'exit' ? permanentExit : door?.kind === 'next' && nextEncounter ? nextEncounter : VILLAGE_ROUTE_ENTRY
    : door?.kind === 'exit' ? showPermanentExit ? permanentExit : { x: 50, y: 10 }
    : door?.kind === 'next' && nextEncounter ? { x: nextEncounter.x > 68 ? nextEncounter.x - 13 : nextEncounter.x + 13, y: nextEncounter.y }
      : { x: 50, y: crossing ? 92 : 93 };
  const doorStart = door?.kind === 'next' ? nextEncounter : routePassage ? selected : encounter;
  const doorTrail = !village && doorStart && door && !(showPermanentExit && door.kind === 'exit') ? 'M' + nodePoint(doorStart) + ' Q' + nodePoint({ x: doorPoint.x, y: doorStart.y }) + ' ' + nodePoint(doorPoint)
      : undefined;
  const status = (node: AreaMapNode) => {
    if (node.id.startsWith('boss-rest-')) return (clearedThrough ?? interaction?.battle ?? -1) >= node.battle ? 'Passed' : 'Before Boss';
    if (!interaction && node.kind === 'battle' && clearedThrough !== undefined && node.battle <= clearedThrough) return 'Defeated';
    if (!interaction) return onApproach && node.kind === 'battle' && node.approach !== undefined ? 'Available' : 'Preview';
    if (node.approach !== undefined && node.approach !== interaction.approach) return 'Other route';
    if (node.battle < interaction.battle) return 'Passed';
    if (node.battle > interaction.battle) return 'Ahead';
    if (node.kind === 'battle') return 'Defeated';
    if (oneWay && node.room !== undefined && outdoorSideRouteClosed(node.room, interaction.visited)) return 'Closed';
    if (forwardVillage && interaction.battle === 0) {
      if (node.kind === 'building' && committedBuilding !== undefined && node.room !== committedBuilding) return 'Closed';
      if (node.fork !== undefined && (committedBuilding === undefined || node.room !== requiredBranch?.room)) return committedBuilding === undefined ? 'Ahead' : 'Closed';
    }
    if (node.fork !== undefined && nodes.some(sibling => sibling.fork === node.fork && sibling.room !== node.room &&
      sibling.room !== undefined && interaction.visited.includes(sibling.room))) return 'Closed';
    return node.room !== undefined && interaction.visited.includes(node.room) ? 'Visited' : 'Available';
  };
  const closePanels = () => {
    setDetails(undefined); setHelpAnchor(undefined); setDoorAnchor(undefined); setMarketAnchor(undefined); setExitAnchor(undefined);
  };
  const showDetail = (node: AreaMapNode, anchor: HTMLButtonElement) => {
    closePanels();
    setSelection(node.id);
    if (classified || node.kind !== 'battle' || village || (onApproach && node.approach !== undefined)) {
      setDetails(details?.id === node.id ? undefined : {id:node.id, anchor});
    }
  };
  const exitCleared = clearedThrough !== undefined && clearedThrough >= battles.length - 1;
  const previewExit = !interaction && !onApproach && !passage;
  const endNote = village ? (forwardVillage ? 'The exit opens after you defeat the Village Patrol.' : 'The exit opens after the gate encounter.')
    : 'Win the final encounter to continue to the region map. Roadside curios are optional.';
  const square = graph ? {x:VILLAGE_ROUTE_MARKET.x,y:VILLAGE_ROUTE_MARKET.y + 4.5} : {x:50,y:59};
  if (roomEvent && currentRoom !== undefined && dismissedRoom !== currentRoom) return <RoomEncounter
    building={village && currentNode?.kind === 'building' ? currentRoom : undefined}
    event={roomEvent} card={roomCard} onChoice={roomEvent.cardOffer && onRoomCardChoice ? take => { onRoomCardChoice(take); setDismissedRoom(currentRoom); } : undefined}
    onContinue={() => setDismissedRoom(currentRoom)} />;

  const mapInfo = (classified || hasForks || onApproach || village) ? <button type="button" className="local-area-help" aria-label="Map information"
    aria-haspopup="dialog" aria-expanded={!!helpAnchor} onClick={event => {
      const anchor = event.currentTarget;
      closePanels(); setHelpAnchor(helpAnchor ? undefined : anchor);
    }}><span aria-hidden="true">i</span></button> : null;
  return <section className="local-area-map prelude-enter" data-terrain={terrain} data-village-forward={!!graph || undefined}
    data-local-region={region || undefined} data-outdoor-forward={!!outdoorLayout || undefined} data-crossing={crossing || undefined} data-gilded-vault={gildedVault || undefined} aria-label={heading + ' area map'}
    onKeyDown={event => { if (onBack && !details && !helpAnchor && !doorAnchor && !marketAnchor && !exitAnchor && event.key === 'Escape' && !(event.target instanceof Element && event.target.closest('dialog'))) { event.stopPropagation(); onBack(); } }}>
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
          <strong>Map information</strong>
          {classified && <div className="map-visit-legend">
            {(Object.keys(MAP_VISIT_LABELS) as MapVisitKind[]).map(kind => <span key={kind}><MapVisitIcon kind={kind}/>{MAP_VISIT_LABELS[kind]}</span>)}
          </div>}
          {oneWay && <p>After the encounter, choose one side path or continue straight. The paths meet again before the next stop.</p>}
          {crossing && <p>The exit is on the far bank. Win the final encounter to open it.</p>}
          {hasForks && !oneWay && <p>{nodes.some(node => status(node) === 'Closed')
            ? 'You’ve chosen a route. The other path is closed.'
            : forwardVillage ? 'Choose one of the three buildings. Each puts you on a one-way route to the Village Patrol.'
              : classified ? 'Commit to one route; the other closes.' : 'Choose either the balm or the card cache. Committing to one closes the other.'}</p>}
          {terrain === 'village' && <p>Start at the bottom and follow the lines to the next stop. Select a marker to see what’s there.</p>}
          {onApproach && <p>Select a skirmish route to begin.</p>}
        </div>
      </ItemInfoPopover>}
    <div className="local-area-chart" ref={chart}>
      {graph ? <VillagePlan name={site.name} selected={selected} routeEdges={graph.edges}
        nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed', visited: status(node) === 'Visited' }))} />
        : gildedVault ? <GildedVaultPlan nodes={nodes} exit={permanentExit} />
          : <MapInk name={site.name} region={region} map={site.map} terrain={terrain} selected={selected ?? (oneWay ? nodes.find(node => node.room !== undefined && node.id !== VAULT_CACHE_ID && status(node) === 'Visited') : undefined)}
            edges={outdoorLayout?.edges} nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed' }))} />}
      {village && <div className="village-market-label" style={{ left: square.x+'%', top:square.y+'%' }}>
        Market Square
        <button type="button" className="village-market-button" aria-label="Market Square information" aria-haspopup="dialog" aria-expanded={!!marketAnchor}
          onClick={event => {
            closePanels(); setSelection(undefined); setMarketAnchor(marketAnchor ? undefined : event.currentTarget);
          }}><span aria-hidden="true">i</span></button>
      </div>}
      {marketAnchor && <ItemInfoPopover anchor={marketAnchor} title="Market Square" onDismiss={() => setMarketAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>Market Square</strong>
          <p>The village crossroads. No fight starts here.</p>
          {!interaction && <p>Clear Gate Watch to visit the village stops.</p>}
          {forwardVillage && <p>Choose one building. The other paths close.</p>}
          <div className="village-market-options">
            {nodes.filter(node => node.kind === 'building' || node.kind === 'skirmish').map(node => <button type="button" key={node.id}
              onClick={() => {
                const anchor = chart.current?.querySelector<HTMLButtonElement>('[data-node-id="' + node.id + '"]');
                if (anchor) showDetail(node, anchor);
              }}>
              <span>{node.kind === 'skirmish' ? classified ? 'Curio skirmish' : node.destination?.heal ? 'Balm skirmish' : 'Card cache skirmish' : node.label}</span>
              <small>{status(node)}</small>
            </button>)}
          </div>
        </div>
      </ItemInfoPopover>}
      {showPermanentExit && door?.kind !== 'exit' && <button type="button" className="local-area-door-button village-locked-exit"
        aria-haspopup="dialog" aria-expanded={!!exitAnchor} aria-label={exitCleared ? 'Exit, cleared' : previewExit ? 'Exit information' : 'Exit, locked'} style={{ left: permanentExit.x+'%', top: permanentExit.y+'%' }}
        onClick={event => { closePanels(); setExitAnchor(exitAnchor ? undefined : event.currentTarget); }}>
        <span className="local-area-door-icon">{exitCleared ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="m5 12 5 5L19 7" /></svg> : <Glyph name="shield" />}</span><span>{exitCleared ? 'Cleared' : 'Exit'}</span>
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
      {doorTrail && <svg className="local-area-ink local-area-door-trail" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
        <path d={doorTrail} vectorEffect="non-scaling-stroke" />
      </svg>}
      {(door || onApproach) && <button type="button" className="local-area-door-button" aria-haspopup="dialog"
        aria-label={'Door: ' + (door?.label ?? 'Choose a route')} aria-expanded={!!doorAnchor}
        style={{ left: doorPoint.x + '%', top: doorPoint.y + '%' }} onClick={event => {
          const anchor = event.currentTarget;
          closePanels();
          setDoorAnchor(doorAnchor ? undefined : anchor);
        }}>
        <span className="local-area-door-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 21h16M6 20V9a6 6 0 0 1 12 0v11M9 20V9a3 3 0 0 1 6 0v11m-2-6h.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg></span>
        <span>{door?.label ?? 'Choose a route'}</span>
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
          {door?.kind === 'exit' && mainCache && status(mainCache) === 'Available' &&
            <small>There’s an unopened card cache on this map.</small>}
          {door && !lockedPatrol && <Button variant="menuPrimary" onClick={() => { setDoorAnchor(undefined); door.onProceed(); }}>{door.label}</Button>}
        </div>
      </ItemInfoPopover>}
      {currentNode && <WraithMapPin x={currentNode.x + (graph && currentNode.kind === 'building' ? currentNode.x > 65 ? -4 : 4 : 0)} y={currentNode.y + (graph ? 5 : 8)} label={currentNode.label}/>}
      {nodes.filter(node => !village || door?.kind !== 'next' || node !== nextEncounter).map(node => <LocalPin key={node.id} node={node} status={status(node)} popup={village || !!onApproach} selected={node.id === selection}
        {...(classified && { kind:visitKind(node,battles) })}
        onClick={anchor => showDetail(node, anchor)} />)}
      {details && detailNode && <ItemInfoPopover key={detailNode.id} anchor={details.anchor} title={detailNode.label}
        onDismiss={() => setDetails(current => current?.id === detailNode.id ? undefined : current)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>{detailNode.label}</strong>
          <small>{status(detailNode)}</small>
          {classified && visitKind(detailNode,battles) === 'rest' ? <p>{detailNode.room === 0 ? 'Rest to recover 50% max HP, explore, or open your stash.'
            : 'Rest to recover 35% max HP, explore, or open your stash.'}</p>
          : classified && visitKind(detailNode,battles) === 'boss' ? <p>Boss Fight. You will get a Rest Site before you face the boss.</p>
          : classified && detailNode.kind === 'building' && detailNode.room === 1 ? <p>Buy Imbue cards or an {BLACKSMITH_BOX_NAME}.</p>
          : classified && detailNode.kind === 'curio' && detailNode.id !== VAULT_CACHE_ID && !detailNode.destination?.secret
            ? <p>{detailNode.skirmish ? 'Win the skirmish first. ' : ''}Discover an event. {detailNode.fork !== undefined || oneWay ? 'Choosing this route closes the other side paths.' : ''}</p>
          : detailNode.kind === 'battle' ? <p>{tier ?? 'Skirmish'}{waves ? ' · ' + waves + (waves === 1 ? ' wave' : ' waves') : ''}{village && detailNode.battle > 0 && !interaction ? '. Clear Gate Watch to unlock this fight.' : ''}</p>
          : detailNode.destination ? <>
            <p>{detailNode.skirmish ? 'Win one skirmish. ' : ''}{detailNode.destination.heal
              ? 'Recover ' + Math.round(detailNode.destination.heal * 100) + '% max HP.'
              : detailNode.id === VAULT_CACHE_ID ? 'Open this main-path cache after the final fight. It counts toward the Gilded Vault.' : 'Claim a card reward.'}</p>
            {status(detailNode) === 'Closed' ? <p>This path closed when you chose the other route.</p>
              : oneWay && detailNode.id !== VAULT_CACHE_ID && status(detailNode) !== 'Visited' ? <p>Choosing this path closes the other side paths.</p>
                : detailNode.fork !== undefined && status(detailNode) !== 'Visited' && <p>Choosing this path closes {nodes.find(node => node.kind === 'curio' && node.fork === detailNode.fork && node.room !== detailNode.room)?.label ?? 'the other route'}.</p>}
          </> : <p>{detailNode.kind === 'building'
            ? forwardVillage ? 'Enter to commit to this route. The other buildings will close.' : 'Follow the village road from Market Square to the door.'
            : status(detailNode) === 'Visited' ? 'You have already explored this spot.' : 'Explore this spot to see what’s there.'}</p>}
          {!interaction && door?.kind === 'enter' && (!village || (detailNode.kind === 'battle' && detailNode.battle === 0)) && <Button variant="menuPrimary" onClick={() => {
            setDetails(undefined);
            door.onProceed();
          }}>{door.label}</Button>}
          {interaction && detailNode.room !== undefined && status(detailNode) === 'Available' &&
            <Button variant="menuPrimary" onClick={() => { setDetails(undefined); interaction.onVisit(detailNode.room!); }}>
              {classified && visitKind(detailNode,battles) === 'rest' ? 'Enter Rest Site' : detailNode.skirmish ? forwardVillage ? 'Start skirmish' : 'Commit to this route' : detailNode.kind === 'building' ? 'Enter building' : 'Explore'}
            </Button>}
        </div>
      </ItemInfoPopover>}
      {children && <div className="local-area-action">{children}</div>}
    </div>
  </section>;
}
