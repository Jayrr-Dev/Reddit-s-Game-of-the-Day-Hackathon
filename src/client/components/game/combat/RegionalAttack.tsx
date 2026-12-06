import type { HeroWeapon } from '../../../../shared/game/types';
import type { HeroAction } from '../../../content/heroLooks';
import { ELEMENT_LOOK } from '../../../content/visuals';
import './regional-attack.css';

export function RegionalAttack({ action, weapon, thrust = false }: { action: HeroAction; weapon: HeroWeapon; thrust?: boolean }) {
  const isSpell = action.style === 'magic' || action.isHealing || action.isSummoning || (action.style === 'support' && action.isDebuffing);
  const spell = action.element ?? (action.isHealing ? 'healing' : undefined);
  const tint = spell === 'ice' ? '#acf3ff' : spell ? ELEMENT_LOOK[spell].energy
    : action.isSummoning ? '#e5ca78' : action.isDebuffing ? '#ce8dff' : '#b1c4ff';
  return (
    <svg aria-hidden="true" viewBox="0 0 100 90"
      className="regional-attack-fx"
      data-regional-effect={isSpell ? 'spell' : action.style}
      data-regional-weapon={weapon}
      data-regional-swing={action.swing}
    >
      {isSpell ? <g className="regional-sigil" fill="none" stroke={tint}>
        <circle cx="50" cy="47" r="29" opacity=".85"/>
        <circle cx="50" cy="47" r="25" strokeDasharray="3 3"/>
        <path d="M50 22L72 60H28ZM50 72L28 34h44Z" opacity=".8"/>
        <circle cx="50" cy="47" r="9" strokeDasharray="1 3"/>
      </g> : action.style === 'melee' ? <g className="regional-cut" fill="none" strokeLinecap="round">
        {thrust ? <path d="M28 44l-13 22m19-14L23 71m19-13L33 74" stroke="#d8f3f9" strokeWidth="2" /> : weapon === 'blunt'
          ? <path d="M27 60l-9 8m58-9l8 8M39 61l-5 11m26-8 5 10M28 49l-12 2m53-1 14 4" stroke="#d7b679" strokeWidth="3"/>
          : <><path d="M17 61Q53 59 90 27Q75 59 28 67Z" fill="#d0a693" opacity=".65"/><path d="M20 61Q55 60 89 28" stroke="#fff0dc" strokeWidth="2"/></>}
      </g> : action.style === 'range' ? <g className="regional-release">
        <path d="M43 45h14m-7-7v14m-5-12 10 10m0-10-10 10" stroke={weapon === 'gun' ? '#ffd093' : '#dadfee'} strokeWidth={weapon === 'gun' ? '2.6' : '1.6'}/>
      </g> : <g className="regional-rise" fill="none" stroke="#c9dca3" strokeWidth="1.8" strokeLinecap="round">
        <path d="M25 58V44l-4 4m4-4 4 4m44 13V47l-4 4m4-4 4 4M49 65V47"/>
      </g>}
    </svg>
  );
}
