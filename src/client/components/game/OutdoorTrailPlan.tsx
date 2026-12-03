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

/** Draws the actual outdoor links using the same trails as the village. */
export function OutdoorTrailPlan({ terrain, nodes, selected, edges, travelled, map }: {
  terrain: Terrain; nodes: readonly TrailNode[]; selected?: AreaMapNode | undefined; edges?: readonly OutdoorEdge[] | undefined;
  travelled?: ReadonlySet<string> | undefined; map: string;
}) {
  const ground = useId();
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
    </pattern></defs>
    <path className="outdoor-trail-ground" d="M0 0h800v420H0Z" />
    <path fill={'url(#' + ground + ')'} d="M0 0h800v420H0Z" />
    <RegionalLocalArt map={map} terrain={terrain} />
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
