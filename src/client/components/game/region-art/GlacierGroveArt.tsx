// --- GLACIER MARCH AND VEILCROSS ENGRAVINGS ---
type GlacierGroveArtProps = { region: number; map: string; terrain: string };
type MotifProps = { x: number; y: number; scale?: number };

// --- SHARED MAP INKS ---
const INK = 'var(--color-map-foliage)';
const STONE = 'var(--color-map-stone)';
const LIGHT = 'var(--color-map-stone-light)';
const WATER = 'var(--color-map-river-deep)';
const FOAM = 'var(--color-map-river-foam)';
const SHADOW = 'var(--color-map-shadow)';
const SNOW = 'var(--color-ink)';
const BARK = 'var(--color-map-bank)';
const FIRS: readonly [number, number, number][] = [[28, 124, .9], [79, 87, 1.1], [132, 112, .7], [724, 302, 1], [774, 337, .8]];
const GROVE: readonly [number, number, number][] = [[35, 113, 1.2], [105, 159, 1], [174, 82, .85], [682, 101, 1.1], [758, 157, 1.25], [54, 377, .9], [714, 398, .85]];
const REEDS = [[25, 242], [111, 290], [167, 361], [658, 286], [751, 362], [792, 238]];

/** Snow shelves distinguish these narrow conifers from the broadleaf groves. */
function SnowFir({ x, y, scale = 1 }: MotifProps) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="7" rx="24" ry="7" fill={SHADOW} opacity=".22" />
    <path d="M-3 7v-35h6V7" fill={STONE} />
    <path d="M0-72 15-45H9l15 24h-9L30 0H-30l15-21h-9l15-24h-6Z" fill={INK} />
    <path d="m0-72 12 24-12-5-11 5Zm0 23 18 24-18-5-18 5Zm0 23 23 22L0-9-23-4Z" fill={SNOW} opacity=".65" />
    <path d="m0-59 1 13m-7 12 6-7m5 29 8 5" fill="none" stroke={INK} opacity=".5" />
  </g>;
}

/** Tall branching trunks and layered leaf fans frame the forest's open route. */
function ElderTree({ x, y, scale = 1 }: MotifProps) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="7" rx="35" ry="10" fill={SHADOW} opacity=".18" />
    <path d="M-23 8-7-4l3-41-17-24 8 2L1-50l12-26 4 4L7-40 11-6 28 9 8 3 1 10-8 3Z" fill={BARK} />
    <path d="M-39-43q-15-14 0-28-3-20 17-23 4-21 26-12 22-10 30 13 24 2 18 26 12 14-6 28L24-48 4-39-15-46Z" fill={INK} opacity=".77" />
    <path d="m-34-63 13-8 17 3m-11-19 16 5 13-8m2 24 16-7 12 7M-2-38-1-7m-5-12-9 17m22-28 1 20" fill="none" stroke={LIGHT} opacity=".42" />
    <path d="M-29-49q-2 14 6 22m48-21q9 18 4 29" fill="none" stroke={INK} opacity=".65" />
  </g>;
}

/** The chapel's ice spire, rose window and flying buttresses identify Glacier March. */
function GlacierChapel() {
  return <g transform="translate(686 71) scale(.82)" stroke={INK} strokeWidth="1.8">
    <ellipse cy="43" rx="83" ry="15" fill={SHADOW} opacity=".2" stroke="none" />
    <path d="M-55 32v-49l55-30 55 30v49L0 49Z" fill={STONE} />
    <path d="M-61-17 0-58 61-17 0-32Z" fill={SNOW} />
    <path d="M-20 39v-75L0-59l20 23v75L0 47Z" fill={LIGHT} />
    <path d="M-24-36 0-104l24 68L0-48Z" fill={SNOW} />
    <path d="M0-94v42m0 7v12M-48 10l-17 15v19l12-4V24l13-12m88-2 17 15v19l-12-4V24L40 12" fill="none" />
    <path d="M-8 42V23q8-17 16 0v19M-43 8V-4q5-10 10 0V9m66 0V-4q5-10 10 0V8" fill={INK} />
    <circle cy="-12" r="10" fill={WATER} />
    <path d="M0-22v20m-10-10h20m-17-7L7-5m-14 0L7-19M-53 32l22 7m62 0 22-7" fill="none" stroke={SNOW} opacity=".75" />
    <path d="m-77 38 8-26 13 26m115 0 12-31 10 34" fill={LIGHT} />
  </g>;
}

/** Open-book gables and a veiled arcade make the woodland archive recognizable. */
function VeiledScriptorium() {
  return <g transform="translate(689 77) scale(.85)" stroke={INK} strokeWidth="1.7" strokeLinejoin="round">
    <ellipse cy="43" rx="85" ry="13" fill={SHADOW} opacity=".22" stroke="none" />
    <path d="M-67 32v-53l30-14L0-22l37-13 30 14v53L0 46Z" fill={LIGHT} />
    <path d="M-76-20-39-50 0-32 39-50 76-20 39-30 0-13-39-30Z" fill={INK} />
    <path d="M-60-25-39-41 0-25l39-16 21 16M0-24v10" fill="none" stroke={LIGHT} />
    <path d="M-58 29V1q8-22 16 0v32m7 1V5q8-22 16 0v32m38 0V5q8-22 16 0v29m7-1V1q8-22 16 0v28" fill={WATER} />
    <path d="M-8 43V9Q0-8 8 9v34" fill={INK} />
    <path d="M-59-7q5 16 0 36m17-33q-6 19 0 37m61-30q5 18 0 34m39-44q-6 14 0 36" fill="none" stroke={SNOW} opacity=".55" />
    <path d="M-12-4v-16L0-33l12 13v16L0 1Z" fill={BARK} />
    <path d="M-7-8v-11L0-16l7-3v11L0-5Zm7-8v11" fill="none" stroke={LIGHT} />
    <path d="M-77 36q19-4 14-37m139 37Q58 24 65-5" fill="none" strokeWidth="4" />
  </g>;
}

/** Chiseled ridges and wind combs leave the middle third free of decoration. */
function GlacierTerrain({ map, terrain }: Pick<GlacierGroveArtProps, 'map' | 'terrain'>) {
  const frozen = map === 'Frozen Lake' || terrain === 'bridge';
  const cave = map === 'Ice Cave' || terrain === 'tunnels';
  const pass = map === 'Mountain Pass' || terrain === 'peak';
  return <g>
    <g fill={SNOW} fillOpacity=".28" stroke={INK} strokeOpacity=".5" strokeWidth="1.5">
      <path d="M0 144 46 73 76 102 117 29 168 79 204 63 242 117 183 108 122 137 63 126Z" />
      <path d="M568 374 611 315 648 341 701 273 746 318 800 292v110l-83-25-68 23Z" />
    </g>
    <g fill="none" stroke={INK} strokeWidth="1.2" opacity=".42">
      <path d="m46 73 5 35 25-6m41-73 5 53 46-3m-46 3-25 39m604 152 8 50 37-5m-37 5-27 43" />
      <path d="M0 200q53-24 129-13t95-9M0 211q69-20 123-12m-97 89q76-19 166-3M0 305q79-24 151-9M591 182q99-20 209-5m-161 18q86-17 161-5M607 402q92-12 173 6" />
    </g>
    {frozen && <g stroke={INK} strokeWidth="1.4">
      <path d="M0 224q62-43 152-11l61 40-37 65-91 22L0 315Zm800-73-91 15-66 42 29 48 83-6 45 25Z" fill={WATER} opacity=".4" />
      <path d="m0 234 63 14 44-25 50 27-24 36-61 8-72-17m76-30 12 25 45 14m574-112 18 36 60 9m-60-9-32 29" fill="none" stroke={FOAM} />
      <path d="m104 310 47-17 34-37m-27 24-17-6m-73-48 13-10m617 24 37-9 15 8" fill="none" />
      <path d="m132 355 50-34 33 6-44 37Z" fill={STONE} />
      <path d="m142 350 39-22m-30 32-4-12m18 9-4-16m17 9-4-17" fill="none" stroke={LIGHT} />
    </g>}
    {cave && <g stroke={INK} strokeWidth="1.7">
      <path d="M0 160 31 125 82 136 139 174 180 244 146 302 103 273 64 224 0 245Z" fill={STONE} />
      <path d="M0 220q48-83 102-25l40 69-42-15-35-34-35 20Z" fill={SHADOW} />
      <path d="m26 177 9 39 11-43m18 5 9 39 8-28m22 12 10 34 4-16M0 272l21-27 10 34 20-13 17 34" fill={SNOW} opacity=".68" />
      <path d="m127 294 12-30 10 19 18-2-12 33Z" fill={LIGHT} />
    </g>}
    {pass && <path d="M0 361 41 245 89 310l40-136 65 133 36 14M18 346l25-67 20 40m66-122 9 70 35 38" fill="none" stroke={INK} strokeWidth="2" opacity=".65" />}
    {map === 'Birch Grove' && <g fill={SNOW} stroke={INK} strokeWidth="1.4">
      <path d="M63 369l6-121h9l-2 121m-4-77-22-23m25 47 24-26M166 395l-3-83h8l7 83" />
      <path d="m68 267 9 2m-10 19 9 2m-9 31 9 2m-10 28 9 2m89-22 8 2m-7 21 9 2m-7 20 9 2" />
      <path d="M39 374q25-12 60 0m47 25q25-11 50-1" fill="none" />
    </g>}
    {!cave && FIRS.map(([x, y, scale]) => <SnowFir key={x} x={x} y={y} scale={scale} />)}
    <GlacierChapel />
  </g>;
}

/** Reed beds, drowned roots and broken boardwalks distinguish marsh from deep woods. */
function GroveTerrain({ map, terrain }: Pick<GlacierGroveArtProps, 'map' | 'terrain'>) {
  const marsh = map === 'Marsh' || terrain === 'bridge';
  const deep = map === 'Deep Forest';
  return <g>
    {marsh && <g stroke={INK} strokeWidth="1.3">
      <path d="M0 169q73-37 152 18t15 83q-53 17-40 59t-46 68L0 382Zm800 12q-122-25-154 40t42 72q68 14 36 66t76 45Z" fill={WATER} opacity=".48" />
      <path d="M4 206q50-14 99 7m-65 34q49-8 98 9M9 349q42 13 81-3m605-116 70-8m-61 36 64-5m-8 94 39 5" fill="none" stroke={FOAM} opacity=".65" />
      <path d="m83 322 68-26 44 9-69 26Z" fill={BARK} />
      <path d="m91 319 44 8m-30-14 44 8m-29-14 43 8m-27-13 40 8m-61 17-5 18m58-39-1 21" fill="none" />
      <path d="M36 283q30-16 56-2m622 24q24-11 48 0" fill="none" />
      {REEDS.map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`} fill="none">
        <path d="M0 8V-23m-2 31q-16-15-14-28M3 8q15-22 13-34m-24 3 4 18m15-22-4 17" />
        <path d="M0-28v8m16-11v8" strokeWidth="4" />
      </g>)}
    </g>}
    {GROVE.map(([x, y, scale]) => <ElderTree key={x} x={x} y={y} scale={scale} />)}
    {deep && <g stroke={INK} fill="none" opacity=".7">
      <path d="M0 246q74-61 91-173m-8 115q58-26 84-81m633 164q-80-83-75-166m13 93q-48-35-67-72" strokeWidth="9" />
      <path d="M20 248q53-28 63-74m652 58q23 15 56 22M104 112q29 22 23 67m579-71q-17 32-4 65" stroke={LIGHT} strokeWidth="1.2" />
      <path d="M12 319q53-23 95 8m-77 8q35-11 69 1m574 23q72-21 127 5" strokeWidth="1.3" />
    </g>}
    {map === 'Birch Grove' && <g stroke={INK} strokeWidth="1.4" fill={LIGHT}>
      <path d="m156 397 5-83h8l2 83m-7-55-15-16m16 29 16-20M624 383l-4-75h8l7 75" />
      <path d="m161 330 7 2m-8 17 8 2m-9 24 10 2m452-54 7 2m-6 18 8 2m-5 19 8 1" />
    </g>}
    {!marsh && <g fill="none" stroke={INK} strokeWidth="1.3" opacity=".5">
      <path d="M3 278q61-22 128-8m-83 15 57-3m543 24q74-27 152-7M12 406q73-26 156-7m459 9q84-16 169-1" />
      <path d="m54 288 4-9 5 8m54 79 5-9 5 8m541-80 4-9 5 8m91 92 4-10 5 8" />
    </g>}
    <VeiledScriptorium />
  </g>;
}

/** Decorative underlay only; routing, encounter pins and exit positions belong to the parent. */
export function GlacierGroveArt({ region, map, terrain }: GlacierGroveArtProps) {
  return <g aria-hidden="true" pointerEvents="none" strokeLinecap="round" strokeLinejoin="round" data-region-art={region}>
    {region === 1 && <GlacierTerrain map={map} terrain={terrain} />}
    {region === 2 && <GroveTerrain map={map} terrain={terrain} />}
  </g>;
}
