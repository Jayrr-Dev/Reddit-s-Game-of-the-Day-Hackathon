// --- GILDED VAULT ---
import { useId } from 'react';
import type { AreaMapNode, AreaPoint } from '../../../shared/game/areaMap';

const WIDTH = 800;
const HEIGHT = 420;
const PILLARS = [-155, -103, 103, 155];
const HOARDS = [[-140,-31,1],[-111,18,.86],[128,-24,1.08],[142,19,.84]] as const;

/** Draw Greed’s underground vault around the real encounter and exit markers. */
export function GildedVaultPlan({ nodes, exit, selected }: { nodes: readonly AreaMapNode[]; exit: AreaPoint; selected?: AreaMapNode | undefined }) {
  const id = useId();
  const boss = nodes.find(node => node.id === 'battle-1') ?? nodes.find(node => node.kind === 'battle');
  const guards = nodes.find(node => node.kind === 'battle' && node !== boss);
  const bossY = (boss?.y ?? 44) * 4.2;
  const guardsY = (guards?.y ?? 79) * 4.2;
  const exitY = exit.y * 4.2;
  return <svg className="local-area-ink gilded-vault-plan" viewBox={'0 0 '+WIDTH+' '+HEIGHT}
    preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id={id+'cave'}><stop stopColor="#392820"/><stop offset="1" stopColor="#100d10"/></radialGradient>
      <radialGradient id={id+'gold'}><stop stopColor="#ecca80"/><stop offset=".61" stopColor="#a77538"/><stop offset="1" stopColor="#543a24"/></radialGradient>
      <linearGradient id={id+'floor'} x2="0" y2="1"><stop stopColor="#524035"/><stop offset="1" stopColor="#2d2224"/></linearGradient>
      <pattern id={id+'masonry'} width="50" height="28" patternUnits="userSpaceOnUse">
        <path d="M0 0h50m0 14H0M14 0v14m23 0v14" fill="none" stroke="#947654" strokeWidth=".65" opacity=".32"/>
      </pattern>
    </defs>
    <path d="M0 0h800v420H0Z" fill={'url(#'+id+'cave)'}/>
    <path d="M0 0h258l-52 73-30 81-50 44 22 84-15 55 71 83H0Zm800 0H542l52 73 30 81 50 44-22 84 15 55-71 83h204Z" fill="#191519" stroke="#2a2020" strokeWidth="1.5"/>
    <path d="M57 0 38 102l55 89-20 88 58 74 11 67M93 0 72 99l62 86-35 95 64 72 24 68M743 0l19 102-55 89 20 88-58 74-11 67M707 0l21 99-62 86 35 95-64 72-24 68" fill="none" stroke="#4e3930" strokeWidth="1" opacity=".55"/>
    <g transform={'translate(400 '+guardsY+')'}>
      <path d="M-83-23h166l16 16v31L78 41H-78l-21-17V-7Z" fill="#150f12" stroke="#8d683d" strokeWidth="3"/>
      <path d="M-77-19H77l15 13v26L75 34H-75l-17-14V-6Z" fill={'url(#'+id+'floor)'}/>
      <path d="M-77-19H77l15 13v26L75 34H-75l-17-14V-6Z" fill={'url(#'+id+'masonry)'}/>
      <path d="M-76-18v45m152-45v45m-126-46v8m100-8v8" fill="none" stroke="#c09354" strokeWidth="1.6"/>
      <path d="M-72-13h15v14h-15zm129 0h15v14H57z" fill="#5a4432" stroke="#b18a50" strokeWidth="1.3"/>
    </g>
    <g transform={'translate(400 '+bossY+')'}>
      <path d="M-190-25l55-49h270l55 49v50l-55 49h-270l-55-49Z" fill="#130f13" stroke="#1c1516" strokeWidth="17"/>
      <path d="M-190-25l55-49h270l55 49v50l-55 49h-270l-55-49Z" fill={'url(#'+id+'floor)'} stroke="#a27640" strokeWidth="3"/>
      <path d="M-179-22l48-44h262l48 44v44l-48 44h-262l-48-44Z" fill={'url(#'+id+'masonry)'} stroke="#714b2e" strokeWidth="1.5"/>
      <path d="M-83-39h166l32 39-32 39H-83l-32-39Z" fill="#40272a" stroke="#92643c" strokeWidth="2"/>
      <path d="M-75-32H75l29 32-29 32H-75L-104 0Z" fill="none" stroke="#b9864e" strokeWidth="1" opacity=".7"/>
      <circle r="25" fill="#302322" stroke="#a97b46" strokeWidth="1.5"/>
      <path d="M0-21 21 0 0 21-21 0Zm-28 0h-30m0 0 10-6m-10 6 10 6m76-6h30m0 0-10-6m10 6-10 6" fill="none" stroke="#c39955" strokeWidth="1.15"/>
      {PILLARS.flatMap(x => [-51,51].map(y => <g key={x+':'+y} transform={'translate('+x+' '+y+')'}>
        <path d="M-13-10H13l4 5v10l-4 5h-26l-4-5V-5Z" fill="#221819" stroke="#86613b" strokeWidth="1.4"/>
        <circle r="6" fill="#57402d" stroke="#b6874e"/><path d="M-2 3Q-5 0 1-6q0 3 3 5l-1 4Z" fill="#ebbc68"/>
      </g>))}
      {HOARDS.map(([x,y,s]) => <g key={x} transform={'translate('+x+' '+y+') scale('+s+')'}>
        <ellipse cy="10" rx="24" ry="8" fill="#201618"/>
        <path d="m-22 10 6-8 7 1 3-8 7 2 4-4 5 5 7 1 7 11-12 4h-26Z" fill={'url(#'+id+'gold)'} stroke="#79532d" strokeWidth="1"/>
        <path d="M-17 8h7m-4 3h7m1-5h6m6 2h8m-5 3h8m-15 1h4m-10-12h5m7 4h5" stroke="#efcc7b" strokeWidth="1.15" strokeLinecap="round"/>
        <path d="M-10-3v-9l4-4H8l4 4v9Z" fill="#66402a" stroke="#c79b57" strokeWidth="1.4"/>
        <path d="M-10-8h22m-16-8v13m11-13v13" fill="none" stroke="#ca9b53" strokeWidth="1"/>
      </g>)}
    </g>
    <g data-active={guards !== undefined && selected?.id === guards.id || undefined}>
      <path className="vault-map-route" d={`M400 390.6V${guards ? guardsY : bossY}`}/>
    </g>
    {guards && <g data-active={boss !== undefined && selected?.id === boss.id || undefined}>
      <path className="vault-map-route" d={`M400 ${guardsY}V${bossY}`}/>
    </g>}
    <path className="vault-map-route" d={`M400 ${bossY}V${exitY}`}/>
    <g transform={'translate(400 '+exitY+')'}>
      <path d="M-48 11v-18l12-14H36L48-7v18l-7 6h-82Z" fill="#30231e" stroke="#9a723e" strokeWidth="2.5"/>
      <path d="M-31 11V-3l8-9h46l8 9v14M-35 15h70" fill="none" stroke="#dbb775" strokeWidth="1.6"/>
      <path d="M-40 9h-6m86 0h6" stroke="#e4c27b" strokeWidth="2.25"/>
    </g>
  </svg>;
}
