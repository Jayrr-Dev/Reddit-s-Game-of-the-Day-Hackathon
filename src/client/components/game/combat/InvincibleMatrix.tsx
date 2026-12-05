// INVINCIBLE MATRIX
// While the villain is Invincible (Hexagonal Matrix and friends) a faint blue hex
// lattice hangs over the whole screen. Each blocked attack flashes it bright; when
// the last stack is spent it shatters into flying hex shards and fades.
import { useEffect, useState, type CSSProperties } from 'react';
import { seeded, spread } from '../../../lib/seeded';
import { playSound } from '../../../lib/gameAudio';
import './invincible-matrix.css';

// --- CONFIG ---
/** Hex shards thrown out when the matrix breaks. */
const SHARD_COUNT = 26;
/** How far a shard flies, as a share of the screen. */
const SHARD_FLIGHT_VW = 38;

type MatrixMode = 'held' | 'shatter' | 'gone';

// --- BLOCK SOUND ---
/** Pitches the shimmer steps through, so back-to-back blocks never ring the same note. */
const BLOCK_PITCHES = [1, 1.12, .9, 1.22, .96, 1.06, .84] as const;
const BLOCK_GAIN = .8;

/**
 * Track the Invincible stacks: light a cluster for each blocked hit, shatter on the last.
 * A stack lost as the turn changes is the round decay, not a block, so it lights nothing.
 */
function useMatrixMode(stacks: number, turn: number) {
  const [previous, setPrevious] = useState(stacks);
  const [previousTurn, setPreviousTurn] = useState(turn);
  const [mode, setMode] = useState<MatrixMode>(stacks > 0 ? 'held' : 'gone');
  const [flashes, setFlashes] = useState(0);
  const [casts, setCasts] = useState(0);
  // Adjust state while rendering (React's "derive from previous prop" pattern) so the
  // shatter starts on the same frame the stack is spent.
  if (stacks !== previous || turn !== previousTurn) {
    const isRoundDecay = turn !== previousTurn;
    setPrevious(stacks);
    setPreviousTurn(turn);
    if (stacks > 0) {
      // A fresh cast (from no Invincible) raises the round hex shield first.
      if (previous <= 0) setCasts(count => count + 1);
      setMode('held');
      if (stacks < previous && !isRoundDecay) setFlashes(count => count + 1);
    } else if (previous > 0) setMode('shatter');
  }
  return { mode, flashes, casts, finish: () => setMode('gone') };
}

/** The full-screen lattice, plus the shatter when it breaks. */
export function InvincibleMatrix({ stacks, turn }: { stacks: number; turn: number }) {
  const { mode, flashes, casts, finish } = useMatrixMode(stacks, turn);
  // SOUND: each blocked hit shimmers at the next pitch in the set, with a little random drift.
  useEffect(() => {
    if (!flashes) return;
    const pitch = BLOCK_PITCHES[flashes % BLOCK_PITCHES.length] ?? 1;
    playSound('invincibleBlock', pitch + (Math.random() - .5) * .04, BLOCK_GAIN);
  }, [flashes]);
  // SOUND: the lattice breaking reads like ice shattering, pitched a little higher.
  useEffect(() => {
    if (mode === 'shatter') playSound('frostShatter', 1.18, .62);
  }, [mode]);
  if (mode === 'gone') return null;
  const isShattering = mode === 'shatter';
  return (
    <div className="invincible-matrix" data-shatter={isShattering || undefined} aria-hidden="true"
      onAnimationEnd={event => { if (isShattering && event.target === event.currentTarget) finish(); }}>
      <HexLattice />
      {/* Keyed on each spent stack so a fresh cluster lights up per blocked attack. */}
      {flashes > 0 && !isShattering && <HexCluster key={flashes} seed={flashes} />}
      {isShattering && <MatrixShards />}
      {casts > 0 && !isShattering && <HexShieldBurst key={'cast' + casts} />}
    </div>
  );
}

/** A tiling of hexagon outlines across the screen. */
const HexLattice = () => (
  <svg className="invincible-matrix-lattice" width="100%" height="100%">
    <defs>
      <pattern id="invincible-hex" width="56" height="97" patternUnits="userSpaceOnUse" patternTransform="scale(1.1)">
        <path d="M28 0 L56 16 L56 48 L28 64 L0 48 L0 16 Z M28 64 L28 97 M0 48 L-28 64 M56 48 L84 64" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#invincible-hex)" />
  </svg>
);

// --- CAST SHIELD ---
/** The cast shield is a honeycomb: hexes out to this many rings, so its rim is hex edges, not a circle. */
const SHIELD_RINGS = 4;
const SHIELD_HEX_RADIUS = 11.5;

/** Corner points of one pointy-top hex around (x, y). */
const hexPoints = (x: number, y: number, radius: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = Math.PI / 6 + i * Math.PI / 3;
    return `${(x + radius * Math.cos(angle)).toFixed(2)},${(y + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');

/** Axial hex grid out to SHIELD_RINGS, with each cell's ring (0 = centre) to brighten the rim. */
const SHIELD_CELLS = (() => {
  const cells: { x: number; y: number; ring: number }[] = [];
  for (let q = -SHIELD_RINGS; q <= SHIELD_RINGS; q++) {
    for (let r = Math.max(-SHIELD_RINGS, -q - SHIELD_RINGS); r <= Math.min(SHIELD_RINGS, -q + SHIELD_RINGS); r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      cells.push({ x: Math.sqrt(3) * SHIELD_HEX_RADIUS * (q + r / 2), y: 1.5 * SHIELD_HEX_RADIUS * r, ring });
    }
  }
  return cells;
})();

/** On a fresh cast, a honeycomb hex shield blooms in the centre of the screen, holds, then melts into the lattice. */
const HexShieldBurst = () => (
  <div className="invincible-matrix-burst">
    <svg viewBox="-100 -100 200 200" width="100%" height="100%">
      {SHIELD_CELLS.map(cell => (
        <polygon key={cell.x + ':' + cell.y} points={hexPoints(cell.x, cell.y, SHIELD_HEX_RADIUS * .96)}
          fill="#5cc8ff" fillOpacity={.05 + cell.ring * .07}
          stroke={cell.ring === SHIELD_RINGS ? '#e4f9ff' : 'currentColor'} strokeWidth={cell.ring === SHIELD_RINGS ? 1.8 : 1.1} />
      ))}
    </svg>
  </div>
);

// --- BLOCK CLUSTER ---
/** The lattice tile (matches the pattern below): hexes of radius 32 on a 56 x 97 grid, scaled 1.1. */
const TILE_W = 56;
const TILE_H = 97;
const HEX_RADIUS = 32;
const LATTICE_SCALE = 1.1;
/** Cells within this distance of the cluster's centre can light, and some of them randomly don't. */
const CLUSTER_REACH = 150;
const CLUSTER_KEEP_CHANCE = .7;
/** The middle band of the screen (as a share of width and height) the cluster's centre is picked from. */
const CENTRAL_MIN = .35;
const CENTRAL_MAX = .65;
const isCentral = (share: number) => share >= CENTRAL_MIN && share <= CENTRAL_MAX;

type HexCell = { x: number; y: number; ring: number };

/** Every lattice hex centre on screen: the drawn hexes, plus the hex-shaped gaps between them. */
const latticeCells = (width: number, height: number): { x: number; y: number }[] => {
  const cells: { x: number; y: number }[] = [];
  for (let col = 0; col * TILE_W * LATTICE_SCALE < width + TILE_W; col++) {
    for (let row = 0; row * TILE_H * LATTICE_SCALE < height + TILE_H; row++) {
      cells.push({ x: TILE_W / 2 + col * TILE_W, y: HEX_RADIUS + row * TILE_H });
      cells.push({ x: col * TILE_W, y: HEX_RADIUS + TILE_H / 2 + row * TILE_H });
    }
  }
  return cells;
};

/** A random patch of neighbouring hexes, ringed out from one centre cell. */
const clusterCells = (seed: number): HexCell[] => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const cells = latticeCells(width, height);
  // The cluster centres somewhere random in the middle of the screen, never out at the edges.
  const central = cells.filter(cell => isCentral(cell.x * LATTICE_SCALE / width) && isCentral(cell.y * LATTICE_SCALE / height));
  const pool = central.length ? central : cells;
  const centre = pool[Math.floor(seeded(seed, 11) * pool.length)] ?? { x: 0, y: 0 };
  return cells.flatMap((cell, index) => {
    const distance = Math.hypot(cell.x - centre.x, cell.y - centre.y);
    const isKept = distance === 0 || (distance < CLUSTER_REACH && seeded(seed * 131 + index, 12) < CLUSTER_KEEP_CHANCE);
    return isKept ? [{ ...cell, ring: distance / CLUSTER_REACH }] : [];
  });
};

/** The hexes a blocked attack lights: they flare, hold their glow a while, then fade back into the lattice. */
const HexCluster = ({ seed }: { seed: number }) => {
  const [cells] = useState(() => clusterCells(seed));
  const hex = (cell: HexCell) => [0, 1, 2, 3, 4, 5]
    .map(side => { const angle = Math.PI / 3 * side - Math.PI / 2; return (cell.x + HEX_RADIUS * Math.cos(angle)) + ',' + (cell.y + HEX_RADIUS * Math.sin(angle)); })
    .join(' ');
  return (
    <svg className="invincible-matrix-cluster" width="100%" height="100%">
      <g transform={`scale(${LATTICE_SCALE})`}>
        {cells.map(cell => <polygon key={cell.x + ':' + cell.y} points={hex(cell)} style={{ animationDelay: cell.ring * 160 + 'ms' }} />)}
      </g>
    </svg>
  );
};

/** Hex shards bursting outward from random spots, each on its own path. */
const MatrixShards = () => <>
  {Array.from({ length: SHARD_COUNT }, (_, index) => {
    const style = {
      left: seeded(index, 1) * 100 + '%',
      top: seeded(index, 2) * 100 + '%',
      width: 26 + seeded(index, 3) * 46 + 'px',
      '--shard-x': spread(index, 4) * SHARD_FLIGHT_VW + 'vw',
      '--shard-y': (spread(index, 5) * .6 + .45) * SHARD_FLIGHT_VW + 'vh',
      '--shard-spin': spread(index, 6) * 540 + 'deg',
      animationDelay: seeded(index, 7) * 90 + 'ms',
    } as CSSProperties;
    return <svg key={index} className="invincible-matrix-shard" style={style} viewBox="0 0 56 64">
      <path d="M28 2 L54 17 L54 47 L28 62 L2 47 L2 17 Z" />
    </svg>;
  })}
</>;
