// --- TWIN ECLIPSE AND FINAL THRESHOLD ---
type TwinsSummitArtProps = { region: number; map: string; terrain: string };

// --- MAP INKS ---
const INK = 'var(--color-on-parchment)';
const STONE = 'var(--color-map-stone)';
const LIGHT = 'var(--color-map-stone-light)';
const SHADOW = 'var(--color-map-shadow)';

/** Engraved cliff faces leave the center open for routes and encounters. */
function EclipseRidges({ volcanic }: { volcanic: boolean }) {
  return <g fill={STONE} stroke={INK} strokeWidth="1.4" opacity=".7">
    <path d="M0 146 39 112 66 124 112 48 160 109 187 98 222 155 181 171 144 155 112 169 69 151 24 165Z"/>
    <path d="m38 145 28-21 12 28m34-104-11 66 19-12 24 53m16-46-6 28 28 34M0 171l47 13 42-10 48 18 55-8m-104-69 11-11m-9 22 8-8m33-3 8 12m-3-2 8 12" fill="none"/>
    <path d="M580 139 615 104 638 116 676 49 715 108 746 91 800 152v34l-51-15-45 14-40-20-43 11Z"/>
    <path d="m615 104 9 44 14-32m38-67-10 69 15-13 23 60m42-74-10 41 13 39m-162 17 45-4 31 16 42-7 47 16 48-8m-149-55 9-12m-12 25 10-12m38-4 9 13m-7 1 9 14" fill="none"/>
    <path d="M0 329 43 300 76 313 103 286 141 333 182 360 206 420H0Zm800-3-43-36-41 23-30-31-35 55-35 32-20 51h204Z"/>
    <path d="m43 300 8 57 25-44m27-27-8 67 21-10 38 65m-141-47 38 13 39-9 34 20m633-95-12 65-20-18-39 73m30-107 7 48-36 31m81-16 39-7" fill="none"/>
    {volcanic && <path d="m112 79 6 41-13 25 20 21-8 20m559-101-8 41 17 25-8 27M49 325l10 33-13 27 20 28m670-100-12 31 13 22-17 34" fill="none" stroke={LIGHT} strokeWidth="2"/>}
  </g>;
}

/** Two off-axis eclipses establish Zeruel's country without covering the exit. */
function TwinEclipses() {
  return <g stroke={INK} fill="none" opacity=".62">
    <circle cx="76" cy="48" r="24" strokeWidth="1.6"/><circle cx="170" cy="35" r="17" strokeWidth="1.4"/>
    <path d="M83 26a24 24 0 0 0 0 44A26 26 0 0 1 83 26Zm92-7a17 17 0 0 0 0 32 19 19 0 0 1 0-32Z" fill={LIGHT}/>
    <path d="M76 16v-7m0 78v-7M44 48h-7m78 0h-7M53 25l-5-5m51 51 5 5m66-65V6m-24 29h-5m58 0h-5M14 95q48-14 89-5m36-17q44-9 83-1"/>
  </g>;
}

/** A curled dragon, folded wings, and a cracked egg identify the roost. */
function DragonRoost() {
  return <g transform="translate(682 233)" stroke={INK} strokeLinejoin="round">
    <ellipse cy="28" rx="71" ry="19" fill={SHADOW} opacity=".25" stroke="none"/>
    <path d="m-70 16 17-12 17 7 15-9 23 7 22-8 19 11 22-4 14 13-25 16-33-4-25 8-29-13-25 3Z" fill={STONE} strokeWidth="1.5"/>
    <path d="M-35 8q-14-21 5-29L-49-56l34 12 13 25Q28-34 39-12l12-4 7-12 4 14 13 9-19 9-10-7Q33-6 23 3 8 19-14 14q-14-5-10-13 8-11 26-6-27-14-37 6 0 17 34 17 27-1 40-10-16 24-50 21-29-3-24-21Z" fill={INK} opacity=".83"/>
    <path d="m-25-18 11-19 16 18 20-27 9 29M45-8l7 2M-43 22l23 6m40-3 22-6" fill="none" stroke={LIGHT} strokeWidth="1.2"/>
    <path d="m-51 8-7-10 6-12 6 5 6-5 7 12-6 11Z" fill={LIGHT}/><path d="m-57-1 7 5 5-5 5 4" fill="none"/>
  </g>;
}

/** Broken lintels and exposed masonry distinguish the fallen city's gates. */
function RuinedGate({ final }: { final: boolean }) {
  return <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
    <g fill={STONE}>
      <path d="M29 283V180l12-9-2-24 18 8 13-15 9 24 19 7v112Zm87 0v-98l-8-18 17-24 13 7 7-20 15 19 15-6 4 140Z"/>
      <path d="m70 187 25-28 19 7 13 24-17-7-14-4-17 18ZM19 293l17-9 18 8-6 12H25Zm87 8 10-18 21 2 5 14Zm57-8 15-12 17 7-4 14Z"/>
    </g>
    <path d="M41 279v-89m13 72h23m-35-24h38m-35-26h35m48 67v-94m6 25h33m-37 27h38m-32 25h29M56 213v25m9 0v24m77-52v27m10 0v25" fill="none" opacity=".5"/>
    <path d="M73 280v-68q20-36 40 0v68" fill={SHADOW} opacity=".18"/>
    {final && <path d="M19 315h180m-169 7h156m-143 7h129" stroke={LIGHT} fill="none" opacity=".65"/>}
  </g>;
}

/** Monumental paired piers frame the final threshold with a transparent center. */
function FinalThreshold({ throne }: { throne: boolean }) {
  return <g fill={STONE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
    {[false, true].map(right => <g key={String(right)} transform={right ? 'translate(800 0) scale(-1 1)' : undefined}>
      <path d="M47 126V56l13-8V26l16 10 16-17 16 17 16-10v22l13 8v70l-13 10H61Z"/>
      <path d="M62 123V60h60v63M71 66v45m14-45v45m15-45v45m14-45v45M53 137h78l10 12H43Z" fill="none"/>
      <path d="m49 152-14 27 10 81 22 11 59-9 13-27-8-74Z"/>
      <path d="m56 166 61 5-1 72-51 6ZM43 279h93l16 13H28Z"/>
      <path d="m65 191 21-12 20 14-9 25-14 12-14-13Z" fill={LIGHT} opacity=".7"/>
      <path d="m85 184 1 36m-11-23 22 9M48 302h88m-98 10h111m-121 11h130" fill="none"/>
      {throne && <path d="M62 377v-38l15 8 9-19 10 19 15-8v38l-24 11Z" fill={LIGHT} opacity=".65"/>}
    </g>)}
    <path d="M153 61q41-19 81-12m332 0q41-7 81 12M165 70q36-14 62-11m346 0q26-3 62 11" fill="none" opacity=".45"/>
  </g>;
}

/** Add regional decoration beneath the host's route lines and interactive pins. */
export function TwinsSummitArt({ region, map, terrain }: TwinsSummitArtProps) {
  const summit = region === 8 || terrain === 'summit';
  const twins = region === 7 || terrain === 'twins';
  if (!summit && !twins) return <g/>;
  const ruined = map === 'Fallen City' || map === 'Ancient Ruins';
  const threshold = summit && (map === 'Castle Gates' || map === 'Throne Hall');
  return <g aria-hidden="true" pointerEvents="none" data-region-art={summit ? 'summit' : 'twins'} data-map={map} strokeLinecap="round" strokeLinejoin="round">
    {!threshold && <EclipseRidges volcanic={map === 'Volcanic Pass'}/>}
    {twins && <TwinEclipses/>}
    {map === 'Dragon Roost' && <DragonRoost/>}
    {ruined && <><RuinedGate final={summit}/><g transform="translate(800 46) scale(-1 .82)"><RuinedGate final={false}/></g></>}
    {threshold && <FinalThreshold throne={map === 'Throne Hall'}/>}
    {summit && !threshold && <g fill="none" stroke={LIGHT} strokeWidth="1.4" opacity=".5">
      <path d="M14 48q88-28 188-5M23 57q81-23 151-12m423 6q100-27 190-4M606 61q83-20 174-5"/>
    </g>}
  </g>;
}
