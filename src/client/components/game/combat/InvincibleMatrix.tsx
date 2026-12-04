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

/** Track the Invincible stacks: flash on each one spent, shatter on the last. */
function useMatrixMode(stacks: number) {
  const [previous, setPrevious] = useState(stacks);
  const [mode, setMode] = useState<MatrixMode>(stacks > 0 ? 'held' : 'gone');
  const [flashes, setFlashes] = useState(0);
  // Adjust state while rendering (React's "derive from previous prop" pattern) so the
  // shatter starts on the same frame the stack is spent.
  if (stacks !== previous) {
    setPrevious(stacks);
    if (stacks > 0) {
      setMode('held');
      if (stacks < previous) setFlashes(count => count + 1);
    } else if (previous > 0) setMode('shatter');
  }
  return { mode, flashes, finish: () => setMode('gone') };
}

/** The full-screen lattice, plus the shatter when it breaks. */
export function InvincibleMatrix({ stacks }: { stacks: number }) {
  const { mode, flashes, finish } = useMatrixMode(stacks);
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
      {/* Keyed on each spent stack so the flash replays per blocked attack. */}
      {flashes > 0 && !isShattering && <div key={flashes} className="invincible-matrix-flash"><HexLattice /></div>}
      {isShattering && <MatrixShards />}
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
