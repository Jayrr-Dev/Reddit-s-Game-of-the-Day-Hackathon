// --- RIVER CROSSING ---
import { useId } from 'react';
import type { AreaMapNode } from '../../../shared/game/areaMap';
import { MapTrail } from './MapTrail';
import { CurioLandmark } from './CurioLandmark';
import { RegionalLocalArt } from './RegionalLocalArt';
import type { OutdoorEdge } from './outdoorRouteLayout';
import { OUTDOOR_AREA_EXIT } from '../../../shared/game/roadsideCurios';

const BANK = 'M-30 225C126 191 256 235 395 220S661 172 830 213L830 342C692 307 565 363 402 337S141 313-30 353Z';
const STONES = [[120,224,11],[139,228,6],[237,325,8],[531,206,7],[651,326,13],[674,322,8],[737,193,10]] as const;
const TREES = [[54,156],[84,137],[54,365],[113,380],[727,129],[752,145],[675,370],[723,383]] as const;

/** Draw a stone crossing, with each branch running through its actual map pins. */
export function RiverBridgePlan({ nodes, edges, active, region, map }: {
  nodes: readonly AreaMapNode[]; edges?: readonly OutdoorEdge[] | undefined; active?: AreaMapNode | undefined; region: number; map: string;
}) {
  const id = useId();
  const rooms = nodes.filter(node => node.kind === 'curio' || node.kind === 'building');
  /** Follow the far bank through the skirmish to its reward. */
  const route = (node: AreaMapNode) => {
    const spot = nodes.find(n => n.kind === 'skirmish' && n.room === node.room && n.battle === node.battle);
    const x = node.x * 8, y = node.y * 4.2;
    if (!spot) return 'M400 188Q400 132 ' + x + ' ' + y;
    const sx = spot.x * 8, sy = spot.y * 4.2, sign = sx < 400 ? -1 : 1;
    return 'M400 188C' + (400 + 45 * sign) + ' 188 ' + (sx - 56 * sign) + ' ' + (sy + 16) + ' ' + sx + ' ' + sy
      + 'S' + (x + 28 * sign) + ' ' + (y + 36) + ' ' + x + ' ' + y;
  };
  return <svg className="local-area-ink river-bridge-plan" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id={id+'grass'}><stop stopColor="#9e9a6b"/><stop offset="1" stopColor="#525c45"/></radialGradient>
      <linearGradient id={id+'water'} x2="0" y2="1"><stop stopColor="#65817b"/><stop offset=".47" stopColor="#3f6364"/><stop offset="1" stopColor="#294a50"/></linearGradient>
      <linearGradient id={id+'stone'}><stop stopColor="#8f8270"/><stop offset=".22" stopColor="#b7a889"/><stop offset=".7" stopColor="#c5b798"/><stop offset="1" stopColor="#827364"/></linearGradient>
      <pattern id={id+'grassHatch'} width="49" height="41" patternUnits="userSpaceOnUse"><path d="m7 11 3-5 2 6m23 16 2-4 3 5M18 32h3" className="river-meadow-ink"/></pattern>
      <pattern id={id+'masonry'} width="36" height="18" patternUnits="userSpaceOnUse"><path d="M0 0h36m0 9H0M10 0v9m17 0v9" className="bridge-paver"/></pattern>
      <clipPath id={id+'bank'}><path d={BANK}/></clipPath>
    </defs>
    <path d="M0 0h800v420H0Z" fill={'url(#'+id+'grass)'}/>
    <path d="M0 0h800v420H0Z" fill={'url(#'+id+'grassHatch)'}/>
    <path className="river-contour" d="M0 88Q99 66 170 104T320 88M0 176Q116 145 197 187T335 174M504 114q133-54 296-30M507 183q145-57 293-30M0 390q125-56 271-8m256 4q151-64 273-6"/>
    <path d={BANK} fill="none" stroke="#343f33" strokeWidth="21" opacity=".5" transform="translate(0 7)"/>
    <path d={BANK} fill="none" stroke="#ad9d72" strokeWidth="12"/>
    <path d={BANK} fill={'url(#'+id+'water)'}/>
    <g clipPath={'url(#'+id+'bank)'} className="river-current">
      <path d="M-20 229C108 200 257 245 384 232S635 184 822 218M-20 251Q142 220 270 252T541 242Q668 208 816 234M-20 275Q85 243 195 273t246 2q195-49 392-14M-20 308q133-42 255-8t258 9q163-53 320-10M-20 340q130-43 240-19t220 29q179-56 390-22"/>
      <path d="M95 238q24-20 52-12m62 96q23-16 49-5m280-88q26-19 50-16m48 128q28-22 55-19M71 282q42-9 89 0m87 11 54 7m227-38 65-16m95 40 47 6"/>
    </g>
    {STONES.map(([x,y,r]) => <g key={x}><ellipse cx={x+3} cy={y+3} rx={r} ry={r*.5} fill="#283c38" opacity=".6"/><path d={'M'+(x-r)+' '+y+'l'+r*.44+' '+(-r*.55)+' '+r+' '+(-r*.1)+' '+r*.5+' '+r*.47+' '+(-r*.52)+' '+r*.33+'h'+(-r*.95)+'Z'} fill="#93927b" stroke="#4a5446" strokeWidth="1"/></g>)}
    {region === 0 && TREES.map(([x,y]) => <g key={x} transform={'translate('+x+' '+y+')'} className="bridge-tree">
      <ellipse cx="3" cy="7" rx="17" ry="6"/><path d="M0 7V-15"/><path d="M-16-3q-1-8 5-11 1-8 9-8 6-4 11 3 8 2 10 10L9-4 2-8-7-2Z"/>
      <path d="m-11-7 7-3m5-7 4 2m3 5 5 1"/>
    </g>)}
    <RegionalLocalArt region={region} map={map} terrain="bridge"/>
    <g className="village-forward-network bridge-forward-network">
      {edges ? edges.map(edge => <MapTrail key={edge.id} id={edge.id} path={edge.path}
        closed={edge.room && nodes.find(node => node.id === edge.room?.id)?.closed}
        active={edge.room !== undefined && active !== undefined && edge.room.room === active.room && edge.room.battle === active.battle} />)
        : <><MapTrail id="bridge-approach" path={'M400 430V'+OUTDOOR_AREA_EXIT.y*4.2}/>
          {rooms.map(node => <MapTrail key={node.id} id={'bridge-'+node.id} path={route(node)} closed={node.closed} />)}</>}
    </g>
    <path d="M371 201h64v170h-64z" fill="#233636" opacity=".48" transform="translate(7 5)"/>
    <path d="M364 233l10-13h52l10 13-9 10h-54Zm0 50 10-13h52l10 13-9 10h-54Zm0 49 10-13h52l10 13-9 10h-54Z" fill="#716555" stroke="#4c4034" strokeWidth="1.5"/>
    <path d="M367 360l8-17V216l-8-13h66l-8 13v127l8 17Z" fill={'url(#'+id+'stone)'} stroke="#4d4135" strokeWidth="2"/>
    <path d="M376 209h48v146h-48z" fill={'url(#'+id+'masonry)'}/>
    <path d="M369 204l7 13v126l-7 15m62-154-7 13v126l7 15" fill="none" stroke="#e0ceaa" strokeWidth="3"/>
    <path className="bridge-deck-route" d="M400 359V203"/>
    {[212,248,282,316,351].map(y => <g key={y} fill="#b8a88a" stroke="#625443" strokeWidth="1"><rect x="370" y={y} width="8" height="6" rx="1"/><rect x="422" y={y} width="8" height="6" rx="1"/></g>)}
    {rooms.filter(node => node.label !== 'Curio' && node.id.startsWith('roadside-')).map(node => <CurioLandmark key={node.id} type="healer"
      x={node.x * 8 + 29} y={node.y * 4.2 - 1} closed={node.closed}/>)}
    {rooms.filter(node => node.label !== 'Curio' && node.fork !== undefined).map(node => <g key={node.id} data-closed={node.closed || undefined}
      transform={'translate('+node.x*8+' '+(node.y*4.2-19)+')'} className="bridge-landmark">
      <ellipse cx="3" cy="6" rx="22" ry="6"/>
      {node.destination?.heal ? <><path fill="#8f8066" d="M-18 2h36l-3 5h-30Z"/><path fill="#c7b397" d="M-13 2v-14L0-24l13 12V2Z"/><path fill="#66614a" d="M-16-12 0-27l16 15-3 2L0-21l-13 11Z"/><path fill="#514438" d="M-4 2v-7a4 4 0 0 1 8 0v7Z"/><path fill="none" stroke="#e2c47a" d="M0-18v5m-2-3h4"/></>
        : <><path fill="#a48b65" d="M-18-12h36V4h-36Z"/><path fill="#635444" d="M-22-12l7-12h30l7 12-4 2h-36Z"/><path fill="none" d="M-13-15h26m-26 9h26m-21 0V2m16-8v8"/><path fill="#684933" d="M-4 4v-9h8v9Z"/></>}
    </g>)}
  </svg>;
}
