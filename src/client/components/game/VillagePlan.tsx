// --- HAND-INKED VILLAGES ---
import { useId } from 'react';
import { hashSeed } from '../../../shared/game/rng';
import type { villageRouteLayout } from '../../../shared/game/villageRouteMap';
import { villageRouteHighlights } from '../../../shared/game/villageRouteMap';
import type { AreaMapNode } from '../../../shared/game/areaMap';

import { VillageFacade, villageFacadeKind } from './VillageFacade';
import { MapTrail } from './MapTrail';
import { CurioLandmark } from './CurioLandmark';

/** Fixed village services remain reachable; only the separate side expeditions exclude one another. */
export function VillagePlan({ nodes, name, selected, routeEdges, travelled }: { nodes: readonly AreaMapNode[]; name: string; selected?: AreaMapNode | undefined; routeEdges?: ReturnType<typeof villageRouteLayout>['edges']; travelled?: ReadonlySet<string> | undefined }) {
  const id = useId();
  const highlighted = travelled ?? (routeEdges && villageRouteHighlights(routeEdges, nodes, selected));
  const variant = hashSeed(name) % 3;
  const services = nodes.filter(node => node.kind === 'building');
  const expeditions = nodes.filter(node => node.kind === 'skirmish');
  const stream = 'M-14 48Q50 64 25 140T31 271T24 440';
  const steps = services.filter(node => (node.room ?? 0) <= 2).sort((a, b) => a.x - b.x).map(node => ({
    node, x: node.x * 8 + (node.room === 2 ? -13 : 1.5), y: node.y * 4.2 + (node.room === 2 ? 1 : 3),
  }));
  const [inn, smithy, shrine] = steps;
  const road = inn && smithy && shrine && {
    left: `C${inn.x + 31} ${inn.y + 31} ${smithy.x - 107} ${smithy.y + 25} ${smithy.x} ${smithy.y + 15}`,
    right: `C${smithy.x + 108} ${smithy.y + 4} ${shrine.x - 40} ${shrine.y + 29} ${shrine.x} ${shrine.y}`,
  };
  const mainTrail = road && inn ? `M${inn.x} ${inn.y} ${road.left} ${road.right}` : '';
  const approach = smithy
    ? `M400 435C438 407 403 353 400 323S370 279 384 254 C394 235 432 231 430 204 Q428 ${smithy.y + 18} ${smithy.x} ${smithy.y + 15}`
    : 'M400 435V245';
  const trailJunction = { x: smithy?.x ?? 400, y: (smithy?.y ?? 165) + 15 };
  const patrol = nodes.find(node => node.kind === 'battle' && node.battle === 1);
  const northRoad = patrol
    ? `M${trailJunction.x} ${trailJunction.y} Q471 ${trailJunction.y + 3} ${patrol.x*8} ${patrol.y*4.2} Q476 42 400 29.4`
    : `M${trailJunction.x} ${trailJunction.y} Q478 153 473 108 T400 29.4`;
  const doorstep = smithy ? `M${smithy.x} ${smithy.y + 15}V${smithy.y}` : '';
  const selectedService = selected?.kind === 'building' && steps.find(step => step.node.id === selected.id);
  const highlight = selectedService && road && inn && smithy && shrine && (selectedService === smithy ? doorstep
    : selectedService === inn ? `M${inn.x} ${inn.y} ${road.left}`
      : `M${smithy.x} ${smithy.y + 15} ${road.right}`);
  return <svg className="local-area-ink village-plan" data-variant={variant} viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id={id} width="22" height="17" patternUnits="userSpaceOnUse">
        <path d="m3 9 2-4 2 4m8 5 2-4 2 4" className="village-grass"/>
      </pattern>
    </defs>
    <path className="village-ground" d="M0 0h800v420H0Z"/>
    <path fill={'url(#' + id + ')'} d="M0 0h800v420H0Z"/>
    <path className="village-stream-bank" d={stream}/><path className="village-stream" d={stream}/>
    <path className="village-water-ink" d="M2 69q30 8 16 52M16 208q-7 34 8 55m-1 83q9 29-6 52"/>
    <rect className="village-atlas-neatline" x="5" y="5" width="790" height="410" rx="3"/>
    {routeEdges && <g className="village-forward-network">
      {routeEdges.map(edge => {
        const closed = nodes.some(node => node.closed && ((node.kind === 'building' && node.room === edge.building)
          || (edge.room !== undefined && node.room === edge.room && node.fork === edge.fork)));
        const active = !closed && highlighted?.has(edge.id);
        const a = {x:edge.from.x*8,y:edge.from.y*4.2};
        const b = {x:edge.to.x*8,y:edge.to.y*4.2};
        const midX = (a.x+b.x)/2;
        const midY = (a.y+b.y)/2;
        const trail = Math.abs(a.x-b.x) < 1 ? `M${a.x} ${a.y}L${b.x} ${b.y}`
          : `M${a.x} ${a.y} Q${midX} ${midY + (a.x < b.x ? 7 : 4)} ${b.x} ${b.y}`;
        return <MapTrail key={edge.id} id={edge.id} path={trail} closed={closed} active={active} />;
      })}
    </g>}
    {!routeEdges && <g className="village-road-network">
      <path className="village-street-shadow" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} />
      <path className="village-street" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} />
      <path className="village-trail-guide" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} vectorEffect="non-scaling-stroke" />
      {highlight && <g className="village-service-route" data-active="true">
        <path className="village-route-emphasis" d={`${approach} ${highlight}`} vectorEffect="non-scaling-stroke" />
        <path className="village-trail-guide" d={`${approach} ${highlight}`} vectorEffect="non-scaling-stroke" />
      </g>}
    </g>}
    {!routeEdges && expeditions.map(node => {
      const side = node.x < 50 ? -1 : 1;
      const payoff = nodes.find(candidate => candidate.kind === 'curio' && candidate.room === node.room && candidate.fork === node.fork);
      if (!payoff) return null;
      const x = node.x * 8;
      const y = node.y * 4.2;
      const endX = payoff.x * 8;
      const endY = payoff.y * 4.2;
      const startX = trailJunction.x;
      const startY = trailJunction.y;
      const bend = x + side * 12;
      const path = `M${startX} ${startY} C${startX + side * 100} ${startY - 1} ${x - side * 37} ${y + 35} ${x} ${y} Q${bend} ${(y + endY)/2} ${endX} ${endY}`;
      return <g className="village-expedition" key={node.id} data-active={selected?.fork === node.fork && selected?.room === node.room || undefined} data-closed={node.closed || undefined}><path className="village-side-path-edge" d={path}/><path className="village-side-path" d={path}/><path className="village-trail-guide" d={path} vectorEffect="non-scaling-stroke" /></g>;
    })}
    {!routeEdges && services.map(node => <VillageFacade key={node.id} kind={villageFacadeKind(node.room)} x={node.x * 8} y={node.y * 4.2 - 10} scale={.5} />)}
    {!routeEdges && nodes.filter(node => node.kind === 'curio' && node.fork !== undefined).map(node => <CurioLandmark key={node.id}
      type={node.destination?.heal ? 'healer' : 'cache'} x={node.x * 8} y={node.y * 4.2 - 12} scale={.5} closed={node.closed} />)}
  </svg>;
}
