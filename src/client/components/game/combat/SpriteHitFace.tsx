import './sprite-hit-face.css';

type Face = {
  eyes: readonly [number, number, number, number, number, number];
  skin: string;
  line: string;
  mouth?: readonly [number, number];
};

const FACES = {
  squire: { eyes: [46.28, 51.42, 21.96, 2.2, 1.55, 0], skin: '#b98761', line: '#422b21', mouth: [48.86, 26.51] },
  rogue: { eyes: [46.2, 54.15, 19.65, 2.7, 2.1, 0], skin: '#936c56', line: '#30201d' },
  priest: { eyes: [46.3, 54, 24.45, 2.6, 1.8, 0], skin: '#aa7c59', line: '#412b21' },
  bard: { eyes: [46.05, 54.65, 24, 3, 2.2, 0], skin: '#d89a74', line: '#593521', mouth: [50.45, 30.6] },
  archer: { eyes: [46.1, 54.85, 24.2, 3.1, 1.95, 0], skin: '#d7a17f', line: '#573a2b', mouth: [50.45, 29.85] },
  shieldmaiden: { eyes: [42.55, 50.95, 19.6, 2.9, 1.9, 0], skin: '#dba482', line: '#55362c', mouth: [46.8, 24.5] },
  crossbowman: { eyes: [39, 47.35, 18.3, 2.8, 1.6, 0], skin: '#bd8c65', line: '#412d23' },
} satisfies Record<string, Face>;

export type SpriteHitFaceId = keyof typeof FACES;

/** Painted facial accents sit over the idle pose for the duration of a direct-hit wince. */
export function SpriteHitFace({ unit, attacking }: { unit: SpriteHitFaceId; attacking?: boolean }) {
  if (attacking) return null;
  const { eyes: [left, right, y, rx, ry, tilt], skin, line, mouth }: Face = FACES[unit];
  return <svg className="sprite-hit-face" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    {[left, right].map((x, side) => (
      <g key={side} transform={`translate(${x} ${y + (side ? tilt : 0)}) scale(${side ? -1 : 1} 1)`}>
        <ellipse rx={rx} ry={ry} fill={skin} />
        <path d={`M ${-rx + .45} -.35 L .1 .5 L ${rx - .4} .05 M ${-rx + .5} -1.45 L ${rx - .5} -.85`}
          fill="none" stroke={line} strokeWidth=".7" strokeLinecap="round" />
      </g>
    ))}
    {mouth && <g transform={`translate(${mouth[0]} ${mouth[1]})`}>
      <ellipse rx="2.75" ry="1.05" fill={skin} />
      <path d="M-1.9 .4 Q-.1 -.9 1.7 -.2" fill="none" stroke={line} strokeWidth=".65" strokeLinecap="round" />
    </g>}
  </svg>;
}
