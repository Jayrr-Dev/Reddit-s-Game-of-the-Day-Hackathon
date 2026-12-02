import { useId } from 'react';
import type { AreaMapNode } from '../../../shared/game/areaMap';
import { MapTrail } from './MapTrail';
import type { OutdoorEdge } from '../../../shared/game/outdoorRouteLayout';
import { OUTDOOR_AREA_EXIT } from '../../../shared/game/roadsideCurios';
import { RegionalLocalArt } from './RegionalLocalArt';
import './outdoorTrailPlan.css';

type Terrain = 'road' | 'woods' | 'peak';
type Point = Pick<AreaMapNode, 'x' | 'y'>;
type TrailNode = AreaMapNode & { closed?: boolean };

const point = ({ x, y }: Point) => `${x * 8} ${y * 4.2}`;
const trail = (from: Point, to: Point) => {
  const cross = Math.abs(from.x - to.x);
  if (cross < 1) return `M${point(from)}L${point(to)}`;
  return `M${point(from)}Q${point({x:(from.x + to.x) / 2,y:(from.y + to.y) / 2 + 5})} ${point(to)}`;
};
const rocks = [[71,67],[713,55],[51,282],[720,319],[96,387],[647,370]] as const;
const trees = [[53,110],[117,65],[680,112],[742,147],[58,326],[752,344],[124,385],[608,392]] as const;

/** Draws the actual outdoor links using the same trails as the village. */
export function OutdoorTrailPlan({ terrain, nodes, selected, edges, travelled, region, map }: {
  terrain: Terrain; nodes: readonly TrailNode[]; selected?: AreaMapNode | undefined; edges?: readonly OutdoorEdge[] | undefined;
  travelled?: ReadonlySet<string> | undefined; region: number; map: string;
}) {
  const ground = useId();
  const sceneryMask = ground + "-shop-clearance";
  const showDecorations = map !== 'Snowfield';
  const shops = nodes.filter(node => node.label === "Shop");
  const battles = nodes.filter(node => node.kind === 'battle');
  const tracks = battles.map((node, index) => ({ from:battles[index - 1] ?? {x:50,y:93}, to:node }));
  const last = battles.at(-1);
  const branches = nodes.flatMap(node => {
    if (node.kind === 'battle') return [];
    if (node.id.startsWith('roadside-')) return [{from:{x:50,y:45},to:node}];
    const from = node.kind === 'curio' && node.skirmish
      ? nodes.find(n => n.kind === 'skirmish' && n.room === node.room && n.battle === node.battle)
      : battles.find(n => n.battle === node.battle);
    return from ? [{from,to:node}] : [];
  });

  return <svg viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true"
    className="local-area-ink outdoor-trail-plan" data-land={terrain}>
    <defs><pattern id={ground} width="28" height="18" patternUnits="userSpaceOnUse">
      <path d="m3 10 2-4 2 4m11-5 2-3m3 14 2-2" className="outdoor-trail-texture" />
    </pattern>
      {showDecorations && shops.length > 0 && <mask id={sceneryMask} maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="420">
        <path d="M0 0h800v420H0Z" fill="white" />
        {shops.map(shop => <rect key={shop.id} x={shop.x * 8 - 37} y={shop.y * 4.2 - 22} width="74" height="47" rx="13" fill="black" />)}
      </mask>}
    </defs>
    <path className="outdoor-trail-ground" d="M0 0h800v420H0Z" />
    <path fill={'url(#' + ground + ')'} d="M0 0h800v420H0Z" />
    <path className="outdoor-trail-verge" d="M0 0h237Q156 50 162 101T90 218Q42 246 0 240ZM800 0H620q-9 67 61 118t119 90ZM0 313q74-31 122 27t131 80H0Zm800 1q-92-44-132 23t-115 83h247Z" />
    {showDecorations && <g mask={shops.length ? "url(#" + sceneryMask + ")" : undefined}>
    {region === 0 && (terrain === 'peak'
      ? <path className="outdoor-trail-ridge" d="M0 121 56 48 88 75l51-61 69 103m377-8 62-62 31 29 53-61 69 95M0 352l57-37 54 104m582 1 43-72 64 34" />
      : trees.map(([x,y],i) => <g className="outdoor-trail-tree" key={x} transform={`translate(${x} ${y}) scale(${i % 3 === 0 ? 1.16 : .86})`}>
          <ellipse cy="4" rx="20" ry="6" />
          <path d="M0 2v-25" />
          <path d={terrain === 'woods' ? 'M-17-5-7-19h-5L0-42l12 23H7L17-5Z' : 'M-19-10q-4-9 7-14 3-11 15-11 11 2 12 10 10 5 5 13-3 5-17 3-16 4-22-1Z'} />
        </g>))}
    {rocks.map(([x,y]) => <path key={x} className="outdoor-trail-rock" transform={`translate(${x} ${y})`} d="m-7 3 3-7 9-1 5 8Z" />)}
    <RegionalLocalArt region={region} map={map} terrain={terrain}/>
    </g>}
    <g className="village-forward-network outdoor-trail-network">
      {edges ? edges.map(edge => <MapTrail key={edge.id} id={edge.id} path={edge.path}
        closed={edge.room && nodes.find(node => node.id === edge.room?.id)?.closed}
        active={travelled ? travelled.has(edge.id) : selected !== undefined && edge.target?.x === selected.x && edge.target?.y === selected.y} />) : <>
      {last && <MapTrail id="outdoor-exit" path={trail(last, OUTDOOR_AREA_EXIT)} />}
      {[...tracks,...branches].map(({from,to}) => <MapTrail key={to.id} id={to.id} path={trail(from,to)} closed={to.closed}
        active={selected?.id === to.id} />)}
      </>}
    </g>
  </svg>;
}
