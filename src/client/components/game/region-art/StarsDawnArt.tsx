// --- STARS AND DAWN MAP ENGRAVINGS ---
type StarsDawnArtProps = { region: number; map: string; terrain: string };

// Existing map tokens keep the engraving part of the shared parchment palette.
const INK = 'var(--color-parchment-burn)';
const STONE = 'var(--color-map-stone)';
const LIGHT = 'var(--color-map-stone-light)';
const SHADE = 'var(--color-map-shadow)';
const WATER = 'var(--color-map-river-deep)';
const LEAF = 'var(--color-map-foliage)';
const STAR_POINTS = [[32,39],[72,23],[207,49],[238,113],[39,205],[191,250],[65,373],[224,387],[566,28],[687,43],[755,91],[610,198],[763,249],[581,352],[727,381]] as const;
const COLUMNS = [[40,247,.8],[196,360,.66],[737,215,.8]] as const;
const PALMS = [[57,296,1],[110,276,.8],[720,311,1],[751,345,.75]] as const;

/** Broken fluted columns read as ruins without suggesting an interactive doorway. */
function RuinedColumn({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="8" rx="29" ry="9" fill={SHADE} opacity=".22" stroke="none" />
    <path d="M-20 3h40v8h-40Zm7 0v-43l8-4 7 6 11-3V3M-17-43l4-5 8 4 7-2 12 6-3 5H-13Z" fill={STONE} />
    <path d="M-7-36V0m8-32V0m7-33V0M-22 13h44m-12 8 13 3 9-5-12-3Z" fill="none" opacity=".65" />
  </g>;
}

/** An open dome and armillary identify the observatory, even at feed size. */
function Observatory({ broken }: { broken: boolean }) {
  return <g transform="translate(129 116)">
    <ellipse cy="40" rx="90" ry="24" fill={SHADE} opacity=".17" stroke="none" />
    <path d="M-77 25 0 4 77 25 0 52Zm7 8L0 60l70-27M-61 20V-24H61v44L0 40Z" fill={STONE} />
    <path d={broken ? 'M-69-24q6-49 45-58l-8 23 26-8 4 20 30-15 10 14 18-7 13 31Z' : 'M-69-24a69 61 0 0 1 138 0Z'} fill={LIGHT} />
    <path d="M-69-24H69M-52-31q6-32 31-43M-9-78q-22 20-22 47M18-76q22 18 28 45M-57 20h114M-45-18v30m90-30v30" fill="none" opacity=".6" />
    <path d="M-12 35V4a12 17 0 0 1 24 0v31" fill={SHADE} opacity=".55" />
    <g transform="translate(0 -38)"><circle r="21" fill={STONE} /><ellipse rx="28" ry="9" fill="none" transform="rotate(-32)" /><ellipse rx="9" ry="24" fill="none" transform="rotate(-32)" /><path d="m-20 24 40-48M-9 28h18M0 17v11" fill="none" /><circle r="3" fill={LIGHT} /></g>
    <path d="M-53 25l24 7m56 0 20-7m-86-33h9m50 0h9" fill="none" />
  </g>;
}

/** A fallen star chart is carved into a low stone disk, rather than a route marker. */
function StarDial() {
  return <g transform="translate(674 326)">
    <ellipse cy="6" rx="76" ry="37" fill={SHADE} opacity=".17" stroke="none" />
    <ellipse rx="73" ry="34" fill={STONE} /><ellipse rx="61" ry="27" fill="none" />
    <path d="m-44 3 19-18 24 20 25-17 21 18M-25-15l5 29 44-26M-52 16l7 3m-7-29 7-3m34-10v5m42 5 5-3m-1 29 6 3m-36 8v5" fill="none" opacity=".65" />
    {[[-44,3],[-25,-15],[-1,5],[24,-12],[45,6]].map(([x,y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0-4 2-1 5 0 2 1 0 4-2 1-5 0-2-1Z" fill={LIGHT} strokeWidth=".7" />)}
    <path d="m27-28-7 9 9 8-5 8 17 14" fill="none" strokeWidth="2" />
  </g>;
}

/** Side escarpments and sparse star cuts leave the travel corridor unmarked. */
function StarTerrain({ mountain }: { mountain: boolean }) {
  return <g fill="none" opacity=".48">
    <path d={mountain ? 'M0 165 55 55l28 39 51-70 91 154M566 116l58-88 42 57 48-37 86 108' : 'M0 181 53 150 107 169 156 143 235 167M578 163l64-29 64 18 94-37'} />
    <path d="M0 194 57 171l48 15 49-18 72 22M0 206l53-19m55 12 42-18M579 180l66-26 60 19 95-38M0 337l72-34 62 20 87-13M0 350l73-31 61 19 82-13M583 382l65-21 58 24 94-31M591 393l56-17 58 24 95-30" />
    {STAR_POINTS.map(([x,y], index) => <path key={x} transform={`translate(${x} ${y})`} d={index % 3 === 0 ? 'M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z' : 'M-2 0h4M0-2v4'} strokeWidth=".9" />)}
    <path d="m588 54 31 19 33-18 30 36M619 73l-6 39" strokeDasharray="2 5" />
  </g>;
}

/** A fragment of elevated aqueduct carries the same region's astronomical masonry. */
function StarAqueduct() {
  return <g transform="translate(610 84)">
    <path d="M-22 0 173-27v22L-22 22Zm6 19v78l16-3V40q15-29 29-4v53l18-3V31q15-29 29-4v55l18-3V22q15-29 29-4v54l18-2V13q15-29 28-4v58l14-2V-6" fill={STONE} />
    <path d="m-23 7 196-27M-9 3l8 8 8-10m45-9 8 8 8-10m44-9 8 8 8-10" fill="none" />
    <path d="m-17 98 24 3m19-9 26 3m23-9 25 3m23-10 24 3m21-9 20 2" opacity=".5" />
  </g>;
}

/** Cherubiel's map variants share star-carved stone, with different surviving structures. */
function StarsArt({ map, terrain }: { map: string; terrain: string }) {
  const aqueduct = map === 'Old Aqueduct';
  const mountain = map === 'Mountain Pass' || terrain === 'peak';
  return <g>
    <StarTerrain mountain={mountain} />
    <Observatory broken={map !== 'Starfall Plateau'} />
    {aqueduct ? <StarAqueduct /> : <g transform="translate(698 102)" fill="none" opacity=".65"><ellipse rx="49" ry="21" /><ellipse rx="36" ry="14" /><path d="M-49 0v13q49 32 98 0V0M0-20v40m-43-30 86 20m-86 0 86-20M-16 31h32" /></g>}
    <StarDial />
    {COLUMNS.map(([x,y,scale]) => <RuinedColumn key={x} x={x} y={y} scale={scale} />)}
    {map === 'Ancient Ruins' && <g transform="translate(84 350)"><path d="M-35 0v-44h13v44m37 0v-44h13v44M-39-45l6-13h65l6 13Z" fill={STONE} /><path d="m-29-52 16 1 9-5 8 6 21-2M-40 5h82" fill="none" /></g>}
  </g>;
}

/** Curving trunks and long split fronds give the oasis its own silhouette. */
function DatePalm({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-4 17Q7-12 0-48l6-1q9 34 1 67Z" fill={STONE} />
    <path d="m0 8 8-3m-6-7 8-3m-6-7 8-3m-7-7 7-3m-8-6 7-3" fill="none" opacity=".6" />
    <path d="M2-46q-28-24-44 5 23-13 37-2-34-5-35 23 18-22 41-25-17-32 1-43-5 20 4 39 9-30 31-23-20 10-25 26 34-14 43 11-21-13-43-7 28 5 28 25-12-13-35-24Z" fill={LEAF} stroke={LEAF} />
  </g>;
}

/** Shallow layered dunes suggest wind direction without competing with route lines. */
function Dunes({ broad }: { broad: boolean }) {
  return <g fill="none" opacity=".4">
    <path d="M-25 69Q61-7 149 55T251 84M-18 79Q72 26 151 65T241 94M-22 98Q66 59 139 85M568 54q128-57 252 27M591 67q105-39 221 23M-20 362q91-83 197-19M-13 377q103-67 224-14M588 353q116-71 231 4M602 365q103-54 214 6M651 383q89-32 154 0" />
    {broad && <path d="M-15 213q113-74 233-16M-15 225q125-56 226-14M587 225q122-69 230-19M604 237q114-52 207-15M22 142l16-5m17 3 21-3m662 165 18-3m-37 17 23-2M57 393l23-4m12 5 13-2" />}
  </g>;
}

/** Domes, pierced screens and slender finials make a desert palace, not a castle recolor. */
function DesertPalace({ fallen }: { fallen: boolean }) {
  return <g transform="translate(126 165)">
    <ellipse cy="18" rx="104" ry="21" fill={SHADE} opacity=".16" stroke="none" />
    <path d="M-87 13v-73h27v73m120 0v-73h27v73M-62 9v-67H62V9Z" fill={STONE} />
    <path d={fallen ? 'M-53-58q0-29 23-38l-5 22 17-6 12 12 22-13 12 13 21 10Z' : 'M-53-58q0-31 53-51 53 20 53 51Z'} fill={LIGHT} />
    <path d="M-94-60q2-14 20-22 18 8 20 22Zm148 0q2-14 20-22 18 8 20 22ZM-77-82v-15m151 15v-15M0-109v-16m-5 6h10M-66-56H66M-94-57h40m108 0h40M-92 15H92m-96 7H96" fill="none" />
    <path d="M-17 9v-24q0-13 17-23 17 10 17 23V9Z" fill={SHADE} opacity=".65" />
    {[-43,38].map(x => <g key={x} transform={`translate(${x} -25)`}><path d="M-7 17V-2q7-16 14 0v19Z" fill={SHADE} opacity=".4" /><path d="m-5-2 10 14m-10 0 10-14M0-6v20" fill="none" strokeWidth=".65" /></g>)}
    <path d="M-78-43v19m8-19v19m140-19v19m8-19v19M-60 2h30m60 0h30" fill="none" opacity=".6" />
  </g>;
}

/** Water, reeds and palms distinguish the Oasis from the dry surrounding maps. */
function Oasis({ large }: { large: boolean }) {
  return <g>
    <path d={large ? 'M557 292q22-32 75-20 40-15 90 10 63 4 64 40-24 36-88 17-65 18-119-9-35-10-22-38Z' : 'M623 325q33-25 77-12 52-7 64 22-28 22-76 10-54 10-65-20Z'} fill={WATER} fillOpacity=".5" stroke={LEAF} strokeOpacity=".5" />
    <path d="M616 312q27-8 47-3m20 17q27 6 49-2m-109 10 30 3m49-27 29 5" fill="none" stroke={LIGHT} opacity=".75" />
    {(large ? PALMS : PALMS.slice(2)).map(([x,y,scale]) => <DatePalm key={x} x={x} y={y} scale={scale} />)}
    <path d="m595 345-4-17m4 12 5-10m143 26 4-17m-3 9 9-9" fill="none" stroke={LEAF} />
  </g>;
}

/** Uriel's dry, inhabited and watered places retain distinct map silhouettes. */
function DawnArt({ map }: { map: string }) {
  const oasis = map === 'Oasis';
  const palace = map === 'Desert Palace';
  const ruins = map === 'Ancient Ruins' || map === 'Fallen City';
  return <g>
    <Dunes broad={!palace && !oasis} />
    {(palace || map === 'Fallen City') && <DesertPalace fallen={!palace} />}
    {oasis && <g transform="translate(115 115)"><path d="M-52 14v-27h104v27M-59-13l19-20h80l19 20Z" fill={STONE} /><path d="M-27 14v-23m54 23V-9M-60 18H60" fill="none" /></g>}
    {(oasis || palace) && <Oasis large={oasis} />}
    {ruins && <><RuinedColumn x={689} y={119} /><RuinedColumn x={750} y={155} scale={.8} /><path d="M593 99v-46h20v12h17V46h20v81h-22v-25l-15-10v12Z" fill={STONE} /><path d="m602 62 8 7-5 16m27-26 11 2m-28 53 15 6m-26-2-11 5" fill="none" /></>}
    {map === 'Dune Sea' && <g transform="translate(126 258)"><path d="M-16 29-8-54 0-68 8-54 16 29Z" fill={STONE} /><path d="M0-68v97m-10-72h20m-23 60h26M-19 33h38m-24-62 5-5 5 5-5 5Z" fill="none" /><path d="M-71 33q41-18 93 0t78-2" fill="none" opacity=".5" /></g>}
    {!oasis && <g fill="none" opacity=".5"><path d="m35 287 8-6 12 4-4 9H35Zm686-47 10-8 16 5 5 11h-29ZM80 361l4-10m-4 7-6-4m663 35 3-12m0 7 6-5" /></g>}
  </g>;
}

/** Decorative outer-third engraving for the shared 800 by 420 local map canvas. */
export function StarsDawnArt({ region, map, terrain }: StarsDawnArtProps) {
  if (region !== 5 && region !== 6) return null;
  return <g aria-hidden="true" pointerEvents="none" data-region-art={region === 5 ? 'stars' : 'dawn'}
    fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity=".83">
    {region === 5 ? <StarsArt map={map} terrain={terrain} /> : <DawnArt map={map} />}
  </g>;
}
