
import { useId } from 'react';
import type { BorrowedPower, BorrowedStat } from '../../../shared/game/borrowedPowers';

type Emblem = BorrowedStat | 'hpFlat' | 'hpPercent' | 'imbue' | 'randomImbue' | 'destroy' | 'transform' | 'addCard' | 'curse';
type Frame = 'assault' | 'vitality' | 'arcana' | 'defense' | 'tactics' | 'imbue' | 'curse';
type Plate = { name: string; frame: Frame; color: string; shadow: string };
const PLATES: Record<Emblem, Plate> = {
  meleePercent: { name:'Assault', frame:'assault', color:'#edaa79', shadow:'#5c2c25' },
  rangePercent: { name:'Assault', frame:'assault', color:'#e3bf7b', shadow:'#4a3325' },
  accuracyPercent: { name:'Tactics', frame:'tactics', color:'#90d4bd', shadow:'#203e3e' },
  magicPercent: { name:'Arcana', frame:'arcana', color:'#bdbafa', shadow:'#392751' },
  bleedDamagePercent: { name:'Bleed', frame:'curse', color:'#eaa0ab', shadow:'#5f2233' },
  afflictionDamagePercent: { name:'Affliction', frame:'arcana', color:'#de9ade', shadow:'#4d2351' },
  shieldFlat: { name:'Defense', frame:'defense', color:'#a5d5e2', shadow:'#274858' },
  shieldPercent: { name:'Defense', frame:'defense', color:'#a5d5e2', shadow:'#274858' },
  healingPercent: { name:'Vitality', frame:'vitality', color:'#b8d99e', shadow:'#364828' },
  hpFlat: { name:'Vitality', frame:'vitality', color:'#e29d91', shadow:'#582d37' },
  hpPercent: { name:'Vitality', frame:'vitality', color:'#f0b7a1', shadow:'#55382c' },
  startingEnergy: { name:'Arcana', frame:'arcana', color:'#9ddaf6', shadow:'#2b4464' },
  maxEnergy: { name:'Arcana', frame:'arcana', color:'#a7cbf7', shadow:'#2d3964' },
  retainEnergy: { name:'Arcana', frame:'arcana', color:'#b9baed', shadow:'#373257' },
  cardsPerTurn: { name:'Tactics', frame:'tactics', color:'#b0dad0', shadow:'#294943' },
  imbue: { name:'Imbue', frame:'imbue', color:'#ead098', shadow:'#594428' },
  randomImbue: { name:'Wild Imbue', frame:'imbue', color:'#e7b98a', shadow:'#5a3a26' },
  destroy: { name:'Purge', frame:'curse', color:'#e8a08a', shadow:'#5a2a22' },
  transform: { name:'Change', frame:'arcana', color:'#c7b2f2', shadow:'#3a2a58' },
  addCard: { name:'Tribute', frame:'tactics', color:'#f0d48a', shadow:'#5a4524' },
  curse: { name:'Curse', frame:'curse', color:'#eaa0ab', shadow:'#5f2233' },
};

/** Find the illustration and frame for the power's actual effect. */
export function powerPlate(power: BorrowedPower): Plate & { emblem: Emblem } {
  const effect = power.benefit;
  const emblem = effect.kind === 'stat' ? effect.stat
    : effect.kind === 'hp' ? effect.percent ? 'hpPercent' : 'hpFlat' : effect.kind;
  return { emblem, ...PLATES[emblem] };
}

/** Painted-glass-inspired silhouettes, one per effect. */
function Sigil({ emblem }: { emblem: Emblem }) {
  switch (emblem) {
    case 'meleePercent': return <><path d="M104 15 97 39 63 68 53 58 81 24Z"/><path d="m46 54 20 20m-7-10-23 21 6 6 23-22" fill="none"/><path d="m64 59 27-29" opacity=".55"/></>;
    case 'rangePercent': return <><path d="M46 17Q100 21 104 83L46 17L38 85Q61 82 70 92" fill="none"/><path d="m43 68 67-35-9-1 3 8m-63 29-7 10 12-3" fill="none"/><circle cx="82" cy="52" r="3"/></>;
    case 'accuracyPercent': return <><path d="M33 55q42-46 84 0-42 46-84 0Z" fill="none"/><circle cx="75" cy="55" r="16"/><circle cx="75" cy="55" r="6" fill="#1d181e"/><path d="M75 19V31m0 48v12m-50-36h13m74 0h13" fill="none"/></>;
    case 'magicPercent': return <><path d="m75 17 12 24 25 14-25 13-12 26-12-26-25-13 25-14Z"/><path d="m75 36 5 14 14 5-14 6-5 13-5-13-14-6 14-5z" fill="#231c39"/><path d="M43 28l5 9m59-9-5 9m5 45-5-9m-59 9 5-9" fill="none"/></>;
    case 'bleedDamagePercent':
    case 'afflictionDamagePercent': return <><path d="M75 17C72 33 97 46 97 63a22 22 0 1 1-44 0c0-14 17-29 22-46Z"/><path d="m62 58 10 6 12-12m-11 12-3 12" stroke="#372033" fill="none"/><circle cx="42" cy="61" r="3"/><circle cx="108" cy="46" r="3"/><circle cx="101" cy="77" r="2"/></>;
    case 'shieldPercent': case 'shieldFlat': return <><path d="m75 20 29 13-4 27q-6 19-25 28-20-9-25-28l-4-27Z"/><path d="m75 31 18 8-3 19q-3.5 11-15 18-11-7-14-18l-3-19Z" fill="#294958"/><path d="M75 42v23m-10-11h20" fill="none"/></>;
    case 'healingPercent': return <><path d="M75 85V44M75 72Q50 75 48 49 73 50 75 67q10-29 33-25-4 25-33 31" fill="none"/><path d="M75 51C49 35 60 19 75 28 89 18 102 37 75 51Z"/><path d="M75 31v14m-6-7h12" stroke="#3b4d32" fill="none"/></>;
    case 'hpFlat': return <><path d="M75 83C64 71 42 57 43 43c1-18 26-22 32-6 7-16 30-12 32 6 2 14-21 28-32 40Z"/><path d="M48 54h15l6-12 10 25 5-13h16" stroke="#512c32" fill="none"/></>;
    case 'hpPercent': return <><path d="M75 85C62 72 45 61 46 48c1-16 22-17 29-5 7-12 28-11 29 5 1 13-16 24-29 37Z"/><path d="M75 25v-9m-20 14-6-8m46 8 6-8m-46 49-23 3m63-3 23 3" fill="none"/><path d="m65 61 20-10" stroke="#5c3a34" fill="none"/><circle cx="66" cy="52" r="2" fill="#5c3a34"/><circle cx="84" cy="61" r="2" fill="#5c3a34"/></>;
    case 'startingEnergy': return <><path d="M80 18 48 62h24l-6 30 39-49H79Z"/><path d="m44 40-7-6m70 35 8 5m-7-43 7-8m-69 58-6 8" fill="none"/></>;
    case 'maxEnergy': return <><path d="m75 16 30 37-30 40-30-40Z"/><path d="m75 16 10 37-10 40-10-40Z" fill="#2e3964"/><path d="M45 53h60" fill="none"/><circle cx="75" cy="53" r="7" fill="#b4d4fa"/></>;
    case 'retainEnergy': return <><path d="M75 88c-15 0-25-11-25-25 0-17 14-25 12-41 12 4 19 15 19 29 5-4 8-9 9-15 19 18 13 52-15 52Z"/><path d="M75 80c-10 0-13-10 0-24 13 14 10 24 0 24Z" fill="#3f3861"/><path d="M41 86h68m-60 7h52" fill="none"/></>;
    case 'cardsPerTurn': return <><rect x="42" y="29" width="34" height="56" rx="4" transform="rotate(-16 59 55)"/><rect x="73" y="28" width="34" height="56" rx="4" transform="rotate(16 90 55)"/><rect x="58" y="23" width="34" height="60" rx="4" fill="#304d49"/><path d="m75 39 10 14-10 14-10-14Z"/></>;
    case 'imbue': case 'randomImbue': return <><rect x="51" y="25" width="47" height="61" rx="4" transform="rotate(-10 75 54)"/><path d="m70 40 3 10 9 4-9 4-3 10-3-10-10-4 10-4Z" fill="#4b3929"/><path d="m86 63 23-35 6 4-23 35-7 5Z" fill="#ae8152"/><circle cx="109" cy="20" r="4"/></>;
    case 'destroy': return <><rect x="56" y="24" width="38" height="58" rx="4" transform="rotate(-8 75 53)"/><path d="m52 30 46 48m0-48-46 48" stroke="#1d181e" strokeWidth="5" fill="none"/><circle cx="44" cy="84" r="3"/><circle cx="108" cy="24" r="3"/></>;
    case 'transform': return <><rect x="38" y="30" width="30" height="46" rx="4" transform="rotate(-10 53 53)"/><rect x="82" y="30" width="30" height="46" rx="4" transform="rotate(10 97 53)" fill="none"/><path d="M60 22q15-10 30 0m-4-6 4 6-7 2M90 88q-15 10-30 0m4 6-4-6 7-2" fill="none"/></>;
    case 'addCard': return <><rect x="54" y="22" width="42" height="64" rx="5"/><path d="M75 38v32M59 54h32" stroke="#3a2d18" strokeWidth="5" fill="none"/><path d="m40 34 5 8m65-8-5 8M40 76l5-8m65 8-5-8" fill="none"/></>;
    case 'curse': return <><path d="m75 19 35 64H40Z" fill="none"/><path d="M65 38c-6 15-8 25 10 35 16-10 17-20 10-35" fill="none"/><circle cx="75" cy="58" r="5"/></>;
  }
}

/** Render a unique color and composition while keeping the card copy accessible. */
export function BorrowedPowerArt({ plate, square = false }: { plate: ReturnType<typeof powerPlate>; square?: boolean }) {
  const id = useId();
  const { emblem, color, shadow } = plate;
  // The square crop keeps the centred emblem for the ledger's grid tiles.
  return <svg className="borrowed-power-art" viewBox={square ? '21 0 108 108' : '0 0 150 108'} aria-hidden="true">
    <defs>
      <radialGradient id={id + 'ground'}><stop stopColor={shadow}/><stop offset="1" stopColor="#1a151a"/></radialGradient>
      <linearGradient id={id + 'emblem'} x2="0.6" y2="1"><stop stopColor="#fff1ca"/><stop offset="1" stopColor={color}/></linearGradient>
    </defs>
    <rect width="150" height="108" fill={'url(#' + id + 'ground)'}/>
    <g fill="none" stroke={color}>
      <path d="M0 17H27L39 4M0 91h27l12 13m111-87h-27L111 4m39 87h-27l-12 13" opacity=".32"/>
      <path d="M75 5 126 54 75 103 24 54Z M75 12l44 42-44 42-44-42Z" opacity=".22"/>
      <circle cx="75" cy="54" r="39" strokeDasharray="2 4" opacity=".46"/>
      <path d="M75 9v9m0 72v9M30 54h9m72 0h9" opacity=".65"/>
    </g>
    <g fill={'url(#' + id + 'emblem)'} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Sigil emblem={emblem}/>
    </g>
  </svg>;
}

/** HUD mark for Borrowed Power: a borrowed flame held in a shackle, its chain still running back to the lender. */
export function BorrowedPowerMark({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2.5c.4 2.4 3.6 3.9 3.6 7a3.6 3.6 0 0 1-7.2 0c0-1.8 1.3-2.7 1.9-4 .6 1 .4 2 .9 2.6.6-1.6.6-3.6.8-5.6Z" fill="currentColor" fillOpacity=".35"/>
    <path d="M6.5 13.5h11l-1.3 4.2a2 2 0 0 1-1.9 1.4H9.7a2 2 0 0 1-1.9-1.4Z"/>
    <path d="M12 19.1v1.4m-2.4 0h4.8M4 15.5h2.6M17.4 15.5H20"/>
  </svg>;
}
