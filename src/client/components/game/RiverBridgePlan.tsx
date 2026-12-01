// --- ENGRAVED RIVER CROSSING ---
import { useId } from 'react';
import type { AreaMapNode } from '../../../shared/game/areaMap';

/** An illustrated crossing follows the same encounter and room coordinates as the controls. */
export function RiverBridgePlan({ nodes }: { nodes: readonly AreaMapNode[] }) {
  const id = useId();
  const river = 'M-30 220C130 180 245 246 400 224S650 180 830 222L830 347C670 320 560 374 400 340S130 315-30 354Z';
  const rooms = nodes.filter(node => node.kind === 'curio' || node.kind === 'building');
  /** Every side trail begins on the shared far-bank approach and passes its real skirmish. */
  const landTrail = (node: AreaMapNode) => {
    const skirmish = nodes.find(candidate => candidate.kind === 'skirmish' && candidate.room === node.room && candidate.battle === node.battle);
    const x = node.x * 8;
    return skirmish ? 'M400 178Q400 164 ' + x + ' ' + skirmish.y * 4.2 + 'Q' + (x + (x < 400 ? -22 : 22)) + ' 102 ' + x + ' ' + node.y * 4.2
      : 'M400 178Q400 122 ' + x + ' ' + node.y * 4.2;
  };
  return <svg className="local-area-ink river-bridge-plan" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id + 'water'} x2="0" y2="1"><stop stopColor="var(--color-map-river-light)"/><stop offset="1" stopColor="var(--color-map-river-deep)"/></linearGradient>
      <pattern id={id + 'ripples'} width="90" height="38" patternUnits="userSpaceOnUse"><path d="M5 12q14-5 30 0m12 15q17-5 32 0" className="river-ripple"/></pattern>
      <pattern id={id + 'pavers'} width="34" height="20" patternUnits="userSpaceOnUse"><path d="M0 0h34v20H0ZM17 0v20" className="bridge-paver"/></pattern>
      <pattern id={id + 'meadow'} width="49" height="41" patternUnits="userSpaceOnUse"><path d="m7 11 3-5 2 6m23 16 2-4 3 5M18 32h3" className="river-meadow-ink"/></pattern>
      <clipPath id={id + 'river'}><path d={river}/></clipPath>
    </defs>
    <path className="river-meadow" d="M0 0h800v420H0Z"/>
    <path d="M0 0h800v420H0Z" fill={'url(#' + id + 'meadow)'}/>
    <path className="river-contour" d="M-20 154Q180 111 295 158T820 143M-20 394Q200 351 375 398T820 401M15 20q110-32 190 5m355 365q110-34 230-9"/>
    <path className="river-bank-shadow" d={river} transform="translate(0 9)"/>
    <path className="river-bank" d={river}/>
    <path d={river} fill={'url(#' + id + 'water)'}/>
    <path d={river} fill={'url(#' + id + 'ripples)'}/>
    <g clipPath={'url(#' + id + 'river)'} className="river-current">
      <path d="M-20 248Q160 205 330 250T820 240M-20 313Q150 272 330 320T820 310M70 279q110-35 235 4m194 19q151 39 293-2"/>
      <path d="m92 247 10-5-4 10m492 60 10-5-4 10M238 301l10-5-4 10"/>
    </g>
    <path className="bridge-approach-edge" d="M400 430V178"/>
    <path className="bridge-approach" d="M400 430V178"/>
    {rooms.map(node => <g key={'trail-' + node.id} data-closed={node.closed || undefined}>
      <path className="bridge-land-trail-edge" d={landTrail(node)}/><path className="bridge-land-trail" d={landTrail(node)}/>
    </g>)}
    <g className="bridge-piers">
      {[244, 300, 342].map(y => <g key={y}><path className="bridge-pier-shadow" d={'M332 ' + y + 'h150v18l-12 10H344l-12-10Z'}/><path className="bridge-pier" d={'M326 ' + (y - 4) + 'h148v14l-11 10H337l-11-10Z'}/></g>)}
    </g>
    <rect className="bridge-deck-shadow" x="352" y="207" width="116" height="165" rx="7"/>
    <rect className="bridge-deck" x="345" y="200" width="110" height="165" rx="5"/>
    <rect x="352" y="204" width="96" height="155" fill={'url(#' + id + 'pavers)'}/>
    <path className="bridge-rail-shadow" d="M344 207v151m112-151v151"/>
    <path className="bridge-rail" d="M344 200v158m112-158v158"/>
    {[203, 239, 275, 311, 347].map(y => <g key={y} className="bridge-post"><rect x="337" y={y} width="14" height="13"/><rect x="449" y={y} width="14" height="13"/></g>)}
    <path className="bridge-deck-route" d="M400 361V203"/>
    {rooms.some(node => node.fork !== undefined) && <g className="bridge-junction"><path d="M400 191v-29m-21 9h43l-8-7m8 7-8 7m-35-7 8-7m-8 7 8 7"/></g>}
    {rooms.map(node => <g key={node.id} data-closed={node.closed || undefined}>
      <g transform={'translate(' + node.x * 8 + ' ' + node.y * 4.2 + ')'}>
        <path className="bridge-destination-shadow" d="M-30 13h60v12h-60Z"/>
        {node.destination?.heal ? <g className="bridge-destination"><path d="M-22-2V-22L0-36l22 14v20M-25-20h50M-15-11h30M-16 9h32"/><path d="M-7-2v-9H7v9"/></g>
          : <g className="bridge-destination"><path d="M-25-4v-23h50v23M-25-19h50M-7-27v23M7-27v23"/><path d="M-29-27l5-7h48l5 7Z"/></g>}
        {node.closed && <path className="bridge-blocked" d="m-22-28 44 27m0-27L-22-1"/>}
      </g>
    </g>)}
    {[{x:70,y:82},{x:135,y:393},{x:661,y:167},{x:727,y:390},{x:305,y:47},{x:582,y:395}].map(({x,y}) => <g key={x} transform={'translate(' + x + ' ' + y + ')'} className="river-willow"><ellipse cx="6" cy="17" rx="31" ry="12"/><path d="M0 18V-15m0 14-20-14m20 7 18-16"/><path d="M-28-8q-4-30 23-31 25-9 35 23L20 2 4-6-12 1Z"/></g>)}
    <g className="river-reeds"><path d="M45 343v-19m0 11-8-9m8 15 9-13M600 205v-21m0 11-10-8m10 13 8-12M246 337v-19m0 11-8-9m8 16 9-13M749 330v-20m0 11-8-9m8 16 9-13"/></g>
    <g className="river-stones"><ellipse cx="99" cy="224" rx="15" ry="8"/><ellipse cx="118" cy="232" rx="9" ry="5"/><ellipse cx="687" cy="341" rx="18" ry="8"/><ellipse cx="711" cy="333" rx="10" ry="6"/></g>
  </svg>;
}
