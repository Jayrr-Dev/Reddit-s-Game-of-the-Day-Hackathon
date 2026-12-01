// --- HAND-INKED VILLAGES ---
import { useId } from 'react';
import { hashSeed } from '../../../shared/game/rng';
import type { AreaMapNode } from '../../../shared/game/areaMap';

import { VillageFacade } from './VillageFacade';
import { VillageMarket } from './VillageMarket';
import { VillageFields } from './VillageFields';

/** Fixed village services remain reachable; only the separate side expeditions exclude one another. */
export function VillagePlan({ nodes, name, selected }: { nodes: readonly AreaMapNode[]; name: string; selected?: AreaMapNode | undefined }) {
  const id = useId();
  const variant = hashSeed(name) % 3;
  const services = nodes.filter(node => node.kind === 'building');
  const expeditions = nodes.filter(node => node.kind === 'skirmish');
  const stream = 'M-14 48Q50 64 25 140T31 271T24 440';
  const steps = services.slice().sort((a, b) => a.x - b.x).map(node => ({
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
    <defs><pattern id={id} width="22" height="17" patternUnits="userSpaceOnUse"><path d="m3 9 2-4 2 4m8 5 2-4 2 4" className="village-grass"/></pattern></defs>
    <path className="village-ground" d="M0 0h800v420H0Z"/><path fill={'url(#' + id + ')'} d="M0 0h800v420H0Z"/>
    <path className="village-stream-bank" d={stream}/><path className="village-stream" d={stream}/>
    <path className="village-water-ink" d="M2 69q30 8 16 52M16 208q-7 34 8 55m-1 83q9 29-6 52"/>
    <VillageFields />
    <g className="village-road-network">
      <path className="village-street-shadow" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} />
      <path className="village-street" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} />
      <path className="village-trail-guide" d={`${approach} ${mainTrail} ${doorstep} ${northRoad}`} vectorEffect="non-scaling-stroke" />
      {highlight && <g className="village-service-route" data-active="true">
        <path className="village-route-emphasis" d={`${approach} ${highlight}`} vectorEffect="non-scaling-stroke" />
        <path className="village-trail-guide" d={`${approach} ${highlight}`} vectorEffect="non-scaling-stroke" />
      </g>}
    </g>
    <VillageMarket />
    {variant === 0 && <g className="village-windmill" transform="translate(635 362)"><path className="village-wall" d="M-13 14l5-45h15l8 45Z"/><path className="village-roof" d="m-15-31 15-17 15 17Z"/><path className="village-timber" d="m-25-48 50 36m-50 0 50-36"/><path className="village-sign" d="m-25-48 8-4 16 19-7 4Zm50 36-8 4L1-27l7-4Zm0-36 4 8L9-24l-4-7ZM-25-12l-4-8 20-16 4 7Z"/></g>}
    {variant === 1 && <g className="village-orchard">{[625,655,685].map(x => <g key={x} transform={'translate(' + x + ' 360)'}><path className="village-timber" d="M0 17V-4"/><circle className="village-orchard-crown" cy="-7" r="16"/><circle className="village-sign" cx="-6" cy="-7" r="3"/><circle className="village-sign" cx="6" cy="-2" r="3"/></g>)}</g>}
    {variant === 2 && <g className="village-gate-fences" fill="none" strokeLinecap="round">
      <path d="M299 402l61-3m88-1 55 2" stroke="#675141" strokeWidth="4" />
      <path d="M299 399l61-3m88-1 55 2" stroke="#b1946a" strokeWidth="2" />
      {[299, 318, 338, 360, 448, 467, 486, 503].map(x => <path key={x} d={`M${x} 403v-12`} stroke="#725740" strokeWidth="2.6" />)}
      <path d="M360 404v-17m88 16v-17" stroke="#533e31" strokeWidth="5" />
    </g>}
    {expeditions.map(node => {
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
    {steps.map(({ node, x, y }) => <circle key={node.id} className="village-doorstep" cx={x} cy={y} r="3.7" />)}
    {services.map(node => <VillageFacade key={node.id} kind={node.room ?? 0} x={node.x*8} y={node.y*4.2-10}/>)}
    {nodes.filter(node => node.kind === 'curio' && node.fork !== undefined).map(node => <g key={node.id} transform={'translate(' + node.x*8 + ' ' + node.y*4.2 + ')'} className="village-payoff" data-closed={node.closed || undefined}>
      {node.destination?.heal ? <><ellipse cx="2" cy="0" rx="13" ry="4" fill="#514637" opacity=".4" /><path d="M-7-15h14v5q6 3 5 8C9 2-8 2-11-2q-2-5 4-8Z" fill="#607b5b" stroke="#413b2d" strokeWidth="1.4" /><path d="M-8-17h16v4H-8Z" fill="#c6a671" stroke="#544331" strokeWidth="1.1" /><path d="M-6-4q7-8 12-5Q5-3-6-4Zm0 0L2-7" fill="#bacb90" stroke="#344d3c" strokeWidth="1" /></>
        : <><ellipse cx="2" cy="0" rx="17" ry="4" fill="#524d3d" opacity=".43" />
          <path d="M-14-3v-10H9v11Z" fill="#71503c" stroke="#422f27" strokeWidth="1.3" />
          <path d="M9-13l6-4v10L9-2Z" fill="#493428" stroke="#422f27" strokeWidth="1.3" />
          <path d="M-14-13q1-6 6-7l19 1 4 2-6 5Z" fill="#8d6748" stroke="#422f27" strokeWidth="1.3" />
          <path d="M-10-14q1-4 4-6m11 7q0-4 4-6M-10-13v10m15-9v9M-14-10l22 1 7-4" fill="none" stroke="#c29b64" strokeWidth="1.25" />
          <path d="m-4-12 5 1v5h-5Z" fill="#d2ae71" stroke="#5d432e" strokeWidth=".75" />
          <circle cx="-1.5" cy="-8" r=".7" fill="#453126" /></>}
    </g>)}
    {[{x:267,y:106},{x:573,y:111},{x:269,y:358},{x:551,y:348}].map((point,index) => <VillageFacade key={index} {...point} kind={0} small/>)}
    {[{x:76,y:392},{x:778,y:171},{x:740,y:376},{x:331,y:67},{x:528,y:73},{x:771,y:274}]
      .filter(({x,y}) => !nodes.some(node => node.kind === 'curio' && Math.abs(node.x * 8 - x) < 56 && Math.abs(node.y * 4.2 - y) < 55))
      .map(({x,y}) => <g key={x} className="village-tree" transform={'translate(' + x + ' ' + y + ') scale(.72)'}><ellipse cx="7" cy="16" rx="29" ry="12"/><path d="M0 14v-36"/><path d="M-28-5q-9-20 8-29-2-22 24-21 24-6 26 18 19 12 4 31L12 1-7-2Z"/><path d="m-13-17 10-9 10 8m3-18 9 10"/></g>)}

  </svg>;
}
