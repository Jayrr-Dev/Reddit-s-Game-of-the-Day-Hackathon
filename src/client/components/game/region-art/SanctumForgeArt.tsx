// --- SANCTUM AND DOMINION ENGRAVINGS ---
type SanctumForgeArtProps = { region: number; map: string; terrain: string };

// --- SHARED PIGMENTS ---
const INK = 'var(--color-on-parchment)';
const STONE = 'var(--color-map-stone)';
const LIGHT = 'var(--color-map-stone-light)';
const SHADE = 'var(--color-map-shadow)';
const METAL = 'var(--color-card-trim-dark)';
const EMBER = 'var(--color-card-trim)';
const BAYS = [0, 34, 68];
const ROCKS = [[35, 260], [91, 340], [710, 283], [756, 369]];

/** Recessed pointed windows give the sacred walls an engraved stone rhythm. */
function Arcade({ x, y, cloister = false }: { x: number; y: number; cloister?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M-13 24h115v7H-13Z" fill={SHADE} stroke="none" />
    <path d="M-8-30h108v54H-8Z" fill={STONE} />
    <path d="M-13-30h118l-5-7H-8ZM-12 18h116v6H-12Z" fill={LIGHT} />
    {BAYS.map(offset => <g key={offset} transform={`translate(${offset} 0)`}>
      <path d="M0 18v-23q0-12 12-19Q24-17 24-5v23Z" fill={SHADE} />
      <path d={cloister ? 'M3 18V-4Q3-14 12-20q9 6 9 16v22' : 'M5 9V-5q0-7 7-12 7 5 7 12V9ZM12-16V9M5-3h14'} fill="none" />
      <path d="M-4-29v45m32-45v45M-7-12h6m26 13h6" fill="none" opacity=".45" />
    </g>)}
  </g>;
}

/** Steep roofs, a bell opening and a narrow apse identify the chapel approach. */
function Chapel({ x, y, tall = false }: { x: number; y: number; tall?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="29" rx="62" ry="12" fill={SHADE} stroke="none" />
    <path d="M-48 20v-46l32-24 46 17v53Z" fill={STONE} />
    <path d="m-55-27 39-32 53 21-7 8-46-17-32 27Z" fill={METAL} />
    <path d="M-16-47v65m-28-42 28-23 42 16M-44 6h24m7-27 36 12" fill="none" opacity=".55" />
    <path d={tall ? 'M25 20v-83l12-31 12 31v83Z' : 'M25 20v-64l12-24 12 24v64Z'} fill={LIGHT} />
    <path d="M32-34v-9q5-8 10 0v9ZM-5 20V0q6-13 12 0v20Z" fill={SHADE} />
    <path d="M21 20h32m-36 5h40m-44 5h48M29-23h16M37-65v-9m-4 4h8" fill="none" />
    <path d="M-38-4v-10l5-6 5 6v10Zm17-9v-10l5-6 5 6v10Z" fill={SHADE} />
  </g>;
}

/** Terraces and a dry fountain suggest a court without marking a destination. */
function Court({ square }: { square: boolean }) {
  return <g>
    <Arcade x={39} y={95} /><Arcade x={654} y={95} />
    <path d="M20 128h140l32 27H20m760-27H640l-32 27h172M25 163h143m469 0h138" fill="none" />
    {[74, 715].map(x => <g key={x} transform={`translate(${x} 340)`}>
      {square ? <><path d="M-40-10h80v34h-80ZM-46-10l12-22h68l12 22Z" fill={STONE} /><path d="M-30-28v15m20-15v15m20-15v15m20-15v15M-32 4h64m-56 0v20m48-20v20" fill="none" /></>
        : <><ellipse rx="40" ry="15" fill={STONE} /><ellipse cy="-3" rx="32" ry="10" fill={SHADE} /><path d="M-5-7v-22h10v22m-23-22q18 16 36 0ZM-24 8h48m-41 5h34" fill={LIGHT} /><path d="M0-29v-12m-7 0h14" fill="none" /></>}
    </g>)}
  </g>;
}

/** Sacred variants keep architectural mass clear of the encounter corridor. */
function Sanctum({ map }: { map: string }) {
  if (map === 'Royal Court' || map === 'City Square') return <Court square={map === 'City Square'} />;
  if (map === 'Old Aqueduct') return <g>
    <Arcade x={28} y={93} cloister /><Arcade x={650} y={93} cloister />
    <path d="M10 53h150m480 0h150M18 40h136m492 0h136M20 148q53 14 121-3m520 5q65 12 119-4" fill="none" />
    <path d="M28 156q43 8 94-3m550 10q47 6 93-6" fill="none" stroke="var(--color-map-river-deep)" />
  </g>;
  const cathedral = map === 'Cathedral Nave' || map === 'Threefold Sanctum';
  return <g>
    <Chapel x={92} y={110} tall={cathedral} /><Chapel x={704} y={105} tall={cathedral} />
    <Arcade x={24} y={340} cloister={!cathedral} /><Arcade x={663} y={355} cloister={!cathedral} />
    {cathedral ? <g fill="none">
      <path d="M19 177h58l-12 25H19m762-35h-58l12 25h46M23 217h39l-10 21H23m754-34h-39l10 21h29" />
      <circle cx="89" cy="83" r="12" /><path d="M77 83h24M89 71v24m-8-20 16 16m0-16-16 16" />
    </g> : <path d="M22 196h95v51H22m12-39h71m-71 13h71m-71 13h71M688 200h87v48h-87m11-35h65m-65 12h65m-65 12h65" fill="none" opacity=".5" />}
  </g>;
}

/** Wheel spokes, a suspended hammer and a furnace mouth identify the forge. */
function Forge() {
  return <g>
    <g transform="translate(83 100)">
      <path d="M-42 29v-62h67v62ZM-48-33l9-12h58l12 12ZM-24-44v-27h14v27" fill={STONE} />
      <path d="M-24 27V6q15-26 30 0v21Z" fill={METAL} />
      <path d="M-17 24q-4-9 6-18-1 8 5 9l4-5 2 14Z" fill={EMBER} stroke="none" />
      <path d="M-36-24h53m-53 13h53M-33 2h8m32 0h12m-55 35h60M-17-77q-9-10 0-18t-1-20" fill="none" />
    </g>
    <g transform="translate(706 101)">
      <circle r="36" fill={METAL} /><circle r="28" fill={STONE} /><circle r="7" fill={METAL} />
      {[0,45,90,135].map(angle => <path key={angle} transform={`rotate(${angle})`} d="M-28 0H28m-39-5v10m78-10v10" fill="none" strokeWidth="3" />)}
      <path d="M-43 47h86m-70-16-7 16m54-16 7 16M-10 40v29h20V40" fill={STONE} />
    </g>
    <g transform="translate(91 331)">
      <path d="M-40 35v-85h75v85m-75-75h75M-26 35v-61h47v61" fill="none" strokeWidth="4" />
      <path d="M-5-40v33m-16 0h32v15h-32ZM-28 25h52l-9 9h-11v8h-17v-8Z" fill={METAL} />
      <path d="M-44 46h86m-77 5h68" fill="none" />
    </g>
    <path d="M659 327h90v41h-90Zm7-7h76v7h-76m-67 20h66m-66 11h66m-49-30v40m30-40v40" fill={STONE} />
  </g>;
}

/** Strata, timber adits and ore carts distinguish the underground locations. */
function Mine({ cave, dungeon }: { cave: boolean; dungeon: boolean }) {
  return <g>
    <path d="M0 28l73-12 72 39-18 54-51 27L0 121Zm800 0-67-12-74 39 16 54 51 27 74-15Z" fill={STONE} />
    <path d="m7 48 63-12 50 24-12 33-38 20-65-11m789-54-63-12-50 24 12 33 38 20 65-11M35 39l8 25-19 31m82-45-21 25 10 22m655-58-8 25 19 31" fill="none" />
    <path d="M41 124V76q28-43 57 0v48Z" fill={SHADE} />
    {!cave && <g>
      <path d="M38 125V65h64v60M33 63h74M48 75l13 13m31-13L79 88" fill="none" strokeWidth="4" />
      {dungeon ? <path d="M49 124V79m13 45V72m14 52V72m13 52V79m-43 24h48" fill="none" /> : <g>
        <path d="M23 215 53 132m-11 84 29-84m-40 56h20m-14-18h21m-14-18h21" fill="none" />
        <path d="m676 322 9 25h43l9-25Zm9-8 8-8 13 5 9-7 14 11Z" fill={METAL} />
        <circle cx="691" cy="352" r="5" fill={STONE} /><circle cx="722" cy="352" r="5" fill={STONE} />
        <path d="M661 363h91m-91 7h91" fill="none" />
      </g>}
    </g>}
    {ROCKS.map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="m-28 14 8-29 26-13 26 20 8 27Z" fill={STONE} />
      <path d="M-20-15 0-4l6-24M0-4l-6 20m6-20 32-4m-14 3 5 11" fill="none" />
    </g>)}
  </g>;
}

/** Basalt shelves and restrained ember seams frame the volcanic approach. */
function Volcano() {
  return <g>
    <path d="M0 139 39 77l22 9 35-62 17 9 54 111-48-17-38 18-41-17Zm800-8-34-54-23 9-34-62-20 9-54 111 48-17 38 18 41-17Z" fill={METAL} />
    <path d="m60 87 17 16 20-57 18 54 21 16M743 87l-19 16-16-57-21 54-21 16" fill="none" stroke={STONE} />
    <path d="M0 315 44 283l54 30 45 58 45 49H0Zm800 0-44-32-54 30-45 58-45 49h188Z" fill={STONE} />
    <path d="m9 341 38-24 37 25-12 34 39 44m-78-70 39 26-22 32m742-67-38-24-37 25 12 34-39 44m78-70-39 26 22 32" fill="none" />
    <path d="m16 395 37-16-13-30 18-12m726 58-37-16 13-30-18-12" fill="none" stroke={EMBER} strokeWidth="2" opacity=".7" />
  </g>;
}

// --- PUBLIC DECORATIVE LAYER ---
/** Draw ornament only; the caller retains terrain, trails and interactive pins. */
export function SanctumForgeArt({ region, map, terrain }: SanctumForgeArtProps) {
  if (region !== 3 && region !== 4) return <g />;
  return <g aria-hidden="true" pointerEvents="none" data-region-art="sanctum-forge"
    data-map={map} fill="none" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" opacity=".72">
    {region === 3 ? <Sanctum map={map} />
      : map === 'Dwarf Forge Hall' || map === 'Dominion Hall' ? <Forge />
        : map === 'Volcanic Pass' || terrain === 'peak' ? <Volcano />
          : <Mine cave={map === 'Cave'} dungeon={map === 'Dungeon'} />}
  </g>;
}
