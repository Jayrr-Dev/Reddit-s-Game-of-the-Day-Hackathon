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
import { RiverBridgePlan } from './RiverBridgePlan';
import { VillagePlan } from './VillagePlan';
import { WraithMapPin } from './WraithMapPin';
import { bridgeMapNodes } from '../../../shared/game/bridgeMapGeometry';
import { VILLAGE_ROUTE_ENTRY, VILLAGE_ROUTE_EXIT, VILLAGE_ROUTE_MARKET, villageRouteLayout } from '../../../shared/game/villageRouteMap';
import { VillageRouteLines } from './VillageRouteLines';
import { VillageInterior } from './VillageInterior';

type Interaction = { battle: number; approach?: AreaApproach; visited: readonly number[]; onVisit: (room: number) => void };
type Passage = { label: string; kind: 'enter' | 'next' | 'exit'; onProceed: () => void };
type Props = {
  passage?: Passage;
  roomEvent?: (RoomEvent & {result?:string}) | undefined;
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

// --- CHAMBER PLAN ---
/** Draws connected cutaway rooms beneath the unchanged encounter controls. */
function ChamberPlan({ nodes, terrain }: { nodes: readonly AreaMapNode[]; terrain: AreaTerrain }) {
  const chamberWidth = 112;
  const chamberHeight = 66;
  /** Routes a passage through a right-angle junction. */
  const passage = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    'M' + nodePoint(from) + ' V' + (from.y + to.y) * 2.1 + ' H' + to.x * 8 + ' V' + to.y * 4.2;
  const battles = nodes.filter(node => node.kind === 'battle');
  const boss = nodes.find(node => node.id === 'battle-1');
  const branching = nodes.some(node => node.approach !== undefined);
  const links = branching && boss ? nodes.filter(node => node.approach !== undefined).map(node => {
    const destination = node.kind === 'battle'
      ? nodes.find(candidate => candidate.kind === 'curio' && candidate.approach === node.approach) ?? boss : boss;
    return passage(node, destination);
  }) : battles.slice(1).map((node, index) => passage(battles[index]!, node));
  nodes.filter(node => node.kind !== 'battle' && node.approach === undefined).forEach(node => {
    const battle = node.kind === 'curio' && node.skirmish
      ? nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle)
      : battles.find(candidate => candidate.battle === node.battle);
    if (battle) links.push(passage(battle, node));
  });
  if (branching) nodes.filter(node => node.kind === 'battle' && node.approach !== undefined)
    .forEach(node => links.push(passage({ x: 50, y: 99 }, node)));
  else if (battles[0]) links.push(passage({ x: battles[0].x, y: 99 }, battles[0]));
  return <svg className="local-area-ink local-area-floorplan" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <path className="local-area-terrain" d={TERRAIN_ART[terrain]} />
    {['wall', 'floor', 'guide'].map(layer => <g key={layer}>
      {links.map((path, index) => <path key={index} className={'local-area-passage-' + layer} d={path} />)}
    </g>)}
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

/** Draws the local route over a terrain-specific engraved map. */
function MapInk({ terrain, nodes, active, name, selected }: { terrain: AreaTerrain; nodes: readonly AreaMapNode[]; active: AreaApproach | undefined; name: string; selected?: AreaMapNode | undefined }) {
  const marker = useId();
  if (terrain === 'bridge') return <RiverBridgePlan nodes={nodes} />;
  if (terrain === 'village') return <VillagePlan nodes={nodes} name={name} selected={selected} />;
  if (nodes.some(node => node.fork !== undefined)) return <ProceduralPlan terrain={terrain} nodes={nodes} />;
  if (terrain === 'city' || terrain === 'citadel' || terrain === 'tunnels') return <ChamberPlan nodes={nodes} terrain={terrain} />;
  const boss = nodes.find(node => node.id === 'battle-1');
  if (boss && nodes.some(node => node.approach !== undefined)) {
    const edge = (from: { x: number; y: number }, to: { x: number; y: number }) =>
      'M' + nodePoint(from) + ' L' + nodePoint({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }) + ' L' + nodePoint(to);
    return <svg className="local-area-ink" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
      <defs><marker id={marker} viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="4" refY="4" orient="auto">
        <path d="m1 1 5 3-5 3" fill="none" stroke="#794728" strokeWidth="1.4" />
      </marker></defs>
      <path className="local-area-terrain" d={TERRAIN_ART[terrain]} vectorEffect="non-scaling-stroke" />
      {nodes.filter(node => node.kind === 'battle' && node.approach !== undefined).map(start => {
        const curio = nodes.find(node => node.kind === 'curio' && node.approach === start.approach)!;
        return <path key={start.id} className="local-area-approach" data-active={active === start.approach || undefined}
          d={[edge({ x: 50, y: 98 }, start), edge(start, curio), edge(curio, boss)].join(' ')}
          markerMid={'url(#' + marker + ')'} vectorEffect="non-scaling-stroke" />;
      })}
      {nodes.filter(node => node.battle === 1 && node.kind === 'curio').map(node =>
        <path key={node.id} className="local-area-branch" d={edge(boss, node)} vectorEffect="non-scaling-stroke" />)}
    </svg>;
  }
  const straight = terrain === 'road' && !nodes.some(node => node.fork !== undefined);
  const battles = nodes.filter(node => node.kind === 'battle');
  const stem = straight ? 'M400 406V35' : 'M400 406 ' + battles.map(node => 'L' + nodePoint(node)).join(' ');
  const paths = straight ? [] : nodes.flatMap(node => {
    const battle = battles[node.battle];
    const junction = battle && nodePoint(battle);
    return node.kind !== 'battle' && junction ? ['M' + junction + ' L' + nodePoint(node)] : [];
  });
  return <svg className="local-area-ink" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <path className="local-area-terrain" d={TERRAIN_ART[terrain]} vectorEffect="non-scaling-stroke" />
    <path className="local-area-track" d={stem} vectorEffect="non-scaling-stroke" />
    {paths.map(path => <path key={path} className="local-area-branch" d={path} vectorEffect="non-scaling-stroke" />)}
  </svg>;
}

/** Uses the same chambers indoors and terrain trails outdoors, marking forfeited doors. */
function ProceduralPlan({ terrain, nodes }: { terrain: AreaTerrain; nodes: readonly AreaMapNode[] }) {
  const indoor = terrain === 'city' || terrain === 'citadel' || terrain === 'tunnels';
  const battles = nodes.filter(node => node.kind === 'battle');
  /** Connects each room to its encounter's shared junction. */
  const branchPath = (node: AreaMapNode) => {
    const battle = node.kind === 'curio' && node.skirmish
      ? nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle)
      : battles.find(candidate => candidate.battle === node.battle);
    return battle ? 'M' + nodePoint(battle) + ' Q' + nodePoint({ x: battle.x, y: (battle.y + node.y) / 2 }) + ' ' + nodePoint(node) : '';
  };
  return <>
    {indoor && <ChamberPlan terrain={terrain} nodes={nodes} />}
    <svg className="local-area-ink" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
      {!indoor && <>
        <path className="local-area-terrain" d={TERRAIN_ART[terrain]} />
        <path className="local-area-track" d={'M400 420 ' + battles.map(node => 'L' + nodePoint(node)).join(' ')} />
        {nodes.filter(node => node.kind !== 'battle').map(node => <path key={node.id} className="local-area-trail" data-closed={node.closed || undefined} d={branchPath(node)} />)}
      </>}
      {nodes.filter(node => node.closed).map(node => <g key={node.id} transform={'translate(' + nodePoint(node).replace(' ', ',') + ')'}>
        <path className="local-area-shut-door" d="M-12-33h24m-21-6 18 12m0-12-18 12" />
      </g>)}
    </svg>
  </>;
}

/** A map pin shows either the present action or a future point to inspect. */
function LocalPin({ node, status, selected, diagram, popup, onClick }: {
  node: AreaMapNode; status: string; selected: boolean; diagram?: boolean; popup?: boolean; onClick: (button: HTMLButtonElement) => void;
}) {
  return <button type="button" className="local-area-pin" data-node-id={node.id} style={{ left: node.x + '%', top: node.y + '%' }}
    data-kind={node.kind} data-status={status} data-fork={node.fork !== undefined || undefined} aria-disabled={status === 'Closed' || undefined}
    aria-label={node.label + ', ' + status + (node.fork !== undefined ? ', choose one path; the other closes' : '')} aria-pressed={selected} aria-haspopup={popup || node.kind !== 'battle' ? 'dialog' : undefined} onClick={event => onClick(event.currentTarget)}>
    {node.kind === 'building' && !diagram ? <AtlasLandmark mark={node.room === 2 ? 'hold' : node.room === 1 ? 'city' : 'village'} />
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
export function LocalAreaMap({ site, battles, heading = site.name, onBack, interaction, branching, onApproach, children, mapHandoff, branchSeed, currentRoom, passage, roomEvent }: Props) {
  const [selection, setSelection] = useState<string>();
  const [illustrated, setIllustrated] = useState(false);
  const [interior, setInterior] = useState<number>();
  const [details, setDetails] = useState<{ id: string; anchor: HTMLButtonElement }>();
  const [helpAnchor, setHelpAnchor] = useState<HTMLButtonElement>();
  const [doorAnchor, setDoorAnchor] = useState<HTMLButtonElement>();
  const [marketAnchor, setMarketAnchor] = useState<HTMLButtonElement>();
  const [exitAnchor, setExitAnchor] = useState<HTMLButtonElement>();
  const chart = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [heading]);
  const terrain = areaTerrain(site);
  useAtlasAmbience(site.map);
  const originals = areaMapNodes(site, battles, branching || interaction?.approach !== undefined);
  const generated = branchSeed ? branchMapNodes(originals, site, battles, branchSeed) : originals;
  const forwardVillage = battles.some(battle => battle.villageStage === 'patrol');
  const graph = terrain === 'village' && (forwardVillage || !illustrated) ? villageRouteLayout(generated) : undefined;
  const committedBuilding = interaction?.visited.find(room => room >= 0 && room < 3);
  const requiredBranch = generated.find(node => node.kind === 'curio' && node.fork !== undefined &&
    (committedBuilding === 0 ? node.x < 50 : committedBuilding === 2 && node.x > 50));
  const lockedPatrol = forwardVillage && interaction?.battle === 0 && (committedBuilding === undefined ||
    (requiredBranch !== undefined && !interaction.visited.includes(requiredBranch.room!)));
  const nodes = graph?.nodes ?? (terrain === 'bridge' ? bridgeMapNodes(generated)
    : terrain === 'village' ? generated.map(node => node.kind === 'skirmish' ? { ...node, y: 27 }
      : node.kind === 'battle' && node.battle === 1 ? { ...node, x: 62, y: 16 } : node) : generated);
  const selected = nodes.find(node => node.id === selection);
  const detailNode = nodes.find(node => node.id === details?.id);
  const currentNode = interaction ? nodes.find(node => (node.kind === 'curio' || node.kind === 'building') && node.room === currentRoom && node.battle === interaction.battle)
    ?? nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle) : undefined;
  const waves = selected?.kind === 'battle' ? selected.approach !== undefined ? 1 : battles[selected.battle]?.waves.length : undefined;
  const tier = selected?.kind === 'battle' && selected.approach !== undefined ? 'Skirmish' : waves ? battleTierName(waves) : undefined;
  const hasForks = nodes.some(node => node.fork !== undefined);
  const canStartRoute = !!onApproach && selected?.kind === 'battle' && selected.approach !== undefined;
  const routePassage: Passage | undefined = onApproach && canStartRoute ? {
    label: 'Start skirmish', kind: 'enter', onProceed: () => onApproach(selected.approach!),
  } : undefined;
  const door = passage ?? routePassage;
  const encounter = nodes.find(node => node.kind === 'battle' && node.approach === undefined);
  const nextEncounter = interaction && nodes.find(node => node.kind === 'battle' && node.battle === interaction.battle + 1);
  const village = terrain === 'village';
  const villageExit = graph ? VILLAGE_ROUTE_EXIT : {x:50,y:7};
  const doorPoint = village ? door?.kind === 'exit' ? villageExit : door?.kind === 'next' && nextEncounter ? nextEncounter : VILLAGE_ROUTE_ENTRY
    : door?.kind === 'exit' ? { x: 50, y: 10 }
    : door?.kind === 'next' && nextEncounter ? { x: nextEncounter.x > 68 ? nextEncounter.x - 13 : nextEncounter.x + 13, y: nextEncounter.y }
      : { x: 50, y: 89 };
  const doorStart = door?.kind === 'next' ? nextEncounter : routePassage ? selected : encounter;
  const doorTrail = !village && doorStart && door ? 'M' + nodePoint(doorStart) + ' Q' + nodePoint({ x: doorPoint.x, y: doorStart.y }) + ' ' + nodePoint(doorPoint)
      : undefined;
  const status = (node: AreaMapNode) => {
    if (!interaction) return onApproach && node.kind === 'battle' && node.approach !== undefined ? 'Available' : 'Preview';
    if (node.approach !== undefined && node.approach !== interaction.approach) return 'Other route';
    if (node.battle < interaction.battle) return 'Passed';
    if (node.battle > interaction.battle) return 'Ahead';
    if (node.kind === 'battle') return 'Defeated';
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
    if (node.kind !== 'battle' || village || (onApproach && node.approach !== undefined)) {
      setDetails(details?.id === node.id ? undefined : {id:node.id, anchor});
    }
  };
  const endNote = nodes.some(node => node.kind === 'battle' && node.battle === 1)
    ? 'The exit opens after you defeat the Village Patrol.' : 'The exit opens after the gate encounter.';
  const square = graph ? VILLAGE_ROUTE_MARKET : {x:50,y:59};
  if (interior !== undefined) return <VillageInterior room={interior} event={currentRoom === interior ? roomEvent : undefined}
    onContinue={() => setInterior(undefined)} />;

  return <section className="local-area-map prelude-enter" data-terrain={terrain} data-route-diagram={!!graph || undefined} aria-label={heading + ' area map'}
    onKeyDown={event => { if (onBack && !details && !helpAnchor && !doorAnchor && !marketAnchor && !exitAnchor && event.key === 'Escape' && !(event.target instanceof Element && event.target.closest('dialog'))) { event.stopPropagation(); onBack(); } }}>
    <header className="local-area-header">
      {onBack && <button type="button" className="map-expand-button" title="Back to regional map" aria-label="Back to regional map" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6M8 12h12"/></svg>
      </button>}
      <div><small>{TERRAIN_LABEL[terrain]}</small><h1 ref={title} tabIndex={-1}>{heading}</h1></div>
      {(hasForks || onApproach) && <button type="button" className="local-area-help" aria-label="Map information"
        aria-haspopup="dialog" aria-expanded={!!helpAnchor} onClick={event => {
          const anchor = event.currentTarget;
          closePanels();
          setHelpAnchor(helpAnchor ? undefined : anchor);
        }}><span aria-hidden="true">i</span> <span>Map info</span></button>}
      {helpAnchor && <ItemInfoPopover anchor={helpAnchor} title="Map information" onDismiss={() => setHelpAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>Map information</strong>
          {hasForks && <p>{nodes.some(node => status(node) === 'Closed')
            ? 'You’ve chosen a route. The other path is closed.'
            : forwardVillage ? 'Choose one of the three buildings. Each puts you on a one-way route to the Village Patrol.'
              : 'Choose either the balm or the card cache. Committing to one closes the other.'}</p>}
          {terrain === 'village' && <p>Start at the bottom and follow the lines to the next stop. Select a marker to see what’s there.</p>}
          {onApproach && <p>Select a skirmish route to begin.</p>}
        </div>
      </ItemInfoPopover>}
      {terrain === 'village' && !forwardVillage && <button type="button" className="village-view-switch" aria-pressed={illustrated}
        onClick={() => { closePanels(); setIllustrated(!illustrated); }}>
        {illustrated ? 'Route map' : 'Village art'}
      </button>}
      <AtlasSettings className="local-area-settings" view={mapHandoff} />
    </header>
    <div className="local-area-chart" ref={chart}>
      {graph ? <VillageRouteLines edges={graph.edges} selected={selected} interaction={!!interaction}
        nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed', visited: status(node) === 'Visited' }))} />
        : <MapInk name={site.name} terrain={terrain} selected={selected} nodes={nodes.map(node => ({ ...node, closed: status(node) === 'Closed' }))} active={interaction?.approach ?? selected?.approach} />}
      {village && <button type="button" className="village-market-button" aria-haspopup="dialog" aria-expanded={!!marketAnchor}
        style={{ left: square.x+'%', top:square.y+'%' }} onClick={event => {
          closePanels(); setSelection(undefined); setMarketAnchor(marketAnchor ? undefined : event.currentTarget);
        }}><span><Glyph name="altar" /></span><span>Market Square</span></button>}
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
              <span>{node.kind === 'skirmish' ? node.destination?.heal ? 'Balm skirmish' : 'Card cache skirmish' : node.label}</span>
              <small>{status(node)}</small>
            </button>)}
          </div>
        </div>
      </ItemInfoPopover>}
      {village && door?.kind !== 'exit' && <button type="button" className="local-area-door-button village-locked-exit"
        aria-haspopup="dialog" aria-expanded={!!exitAnchor} aria-label="Exit, locked" style={{ left: villageExit.x+'%', top: villageExit.y+'%' }}
        onClick={event => { closePanels(); setExitAnchor(exitAnchor ? undefined : event.currentTarget); }}>
        <span className="local-area-door-icon"><Glyph name="shield" /></span><span>Exit locked</span>
      </button>}
      {exitAnchor && <ItemInfoPopover anchor={exitAnchor} title="Exit locked" onDismiss={() => setExitAnchor(undefined)}>
        <div className="item-info-popover-copy local-area-popover-content"><strong>Exit locked</strong><p>{endNote}</p></div>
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
          {door && !lockedPatrol && <Button variant="menuPrimary" onClick={() => { setDoorAnchor(undefined); door.onProceed(); }}>{door.label}</Button>}
        </div>
      </ItemInfoPopover>}
      {currentNode && <WraithMapPin x={currentNode.x} y={currentNode.y + (graph ? 1 : 8)} label={currentNode.label}/>}
      {nodes.filter(node => !village || door?.kind !== 'next' || node !== nextEncounter).map(node => <LocalPin key={node.id} node={node} status={status(node)} diagram={!!graph} popup={village || !!onApproach} selected={node.id === selection}
        onClick={anchor => showDetail(node, anchor)} />)}
      {details && detailNode && <ItemInfoPopover key={detailNode.id} anchor={details.anchor} title={detailNode.label}
        onDismiss={() => setDetails(current => current?.id === detailNode.id ? undefined : current)}>
        <div className="item-info-popover-copy local-area-popover-content">
          <strong>{detailNode.label}</strong>
          <small>{status(detailNode)}</small>
          {detailNode.kind === 'battle' ? <p>{tier ?? 'Skirmish'}{waves ? ' · ' + waves + (waves === 1 ? ' wave' : ' waves') : ''}{village && detailNode.battle > 0 && !interaction ? '. Clear Gate Watch to unlock this fight.' : ''}</p>
          : detailNode.destination ? <>
            <p>{detailNode.skirmish ? 'Win one skirmish. ' : ''}{detailNode.destination.heal
              ? 'Recover ' + Math.round(detailNode.destination.heal * 100) + '% max HP.'
              : 'Claim a card reward.'}</p>
            {status(detailNode) === 'Closed' ? <p>This path closed when you chose the other route.</p>
              : status(detailNode) !== 'Visited' && <p>Choosing this path closes {nodes.find(node => node.kind === 'curio' && node.fork === detailNode.fork && node.room !== detailNode.room)?.label ?? 'the other route'}.</p>}
          </> : <p>{detailNode.kind === 'building'
            ? forwardVillage ? 'Enter to commit to this route. The other buildings will close.' : 'Follow the village road from Market Square to the door.'
            : status(detailNode) === 'Visited' ? 'You have already explored this spot.' : 'Explore this spot to see what’s there.'}</p>}
          {!interaction && door?.kind === 'enter' && (!village || (detailNode.kind === 'battle' && detailNode.battle === 0)) && <Button variant="menuPrimary" onClick={() => {
            setDetails(undefined);
            door.onProceed();
          }}>{door.label}</Button>}
          {interaction && detailNode.room !== undefined && status(detailNode) === 'Available' &&
            <Button variant="menuPrimary" onClick={() => { setDetails(undefined); if (village && detailNode.kind === 'building') setInterior(detailNode.room!); interaction.onVisit(detailNode.room!); }}>
              {detailNode.skirmish ? forwardVillage ? 'Start skirmish' : 'Commit to this route' : detailNode.kind === 'building' ? 'Enter building' : 'Explore'}
            </Button>}
        </div>
      </ItemInfoPopover>}
    </div>
    {children && <footer className="local-area-footer">{children}</footer>}
  </section>;
}
