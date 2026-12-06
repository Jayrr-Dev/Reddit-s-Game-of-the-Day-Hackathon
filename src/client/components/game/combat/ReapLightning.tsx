// ===================================================================
// REAP LIGHTNING
// Reap's strike, built to read like a real violet bolt: a white-hot
// jagged core inside a violet glow, thin forks splitting off, and a soft
// purple haze, all blended additively (screen). The bolt is generated
// (see lib/lightningBolt) and re-rolled every RECRACKLE_MS so it
// crackles; it reaches from the card to the target, holds, and is gone
// as the hit lands.
// Drawn on the fixed shot layer in viewport pixels.
// ===================================================================

import { useEffect, useState } from 'react';
import { buildBolt, type BoltPoint } from '../../../lib/lightningBolt';
import { HEX_LIGHTNING_FLIGHT_MS } from '../../../lib/combatFx';

// --- CONSTANTS ---
/** How often the bolt re-rolls its shape (ms): fast enough to crackle. */
const RECRACKLE_MS = 55;

// --- COMPONENT ---
/** One Reap strike from `from` to `to`, starting after `delayMs`. */
export const ReapLightning = ({ from, to, delayMs }: { from: BoltPoint; to: BoltPoint; delayMs: number }) => {
  const [bolt, setBolt] = useState(() => buildBolt(from, to));
  // CRACKLE: re-roll the bolt's shape while it is on screen.
  useEffect(() => {
    const timer = window.setInterval(() => setBolt(buildBolt(from, to)), RECRACKLE_MS);
    return () => window.clearInterval(timer);
  }, [from, to]);
  return (
    <svg className="reap-lightning pointer-events-none fixed inset-0 size-full overflow-visible" aria-hidden="true"
      style={{ animationDelay: `${delayMs}ms`, animationDuration: `${HEX_LIGHTNING_FLIGHT_MS}ms` }}>
      {/* HAZE: a wide, blurred violet wash around the channel */}
      <path className="reap-lightning-haze" d={bolt.main} pathLength={1} />
      {/* FORKS: thin violet branches */}
      <g className="reap-lightning-forks">
        {bolt.branches.map((branch, i) => <path key={i} d={branch} />)}
      </g>
      {/* CHANNEL: violet glow, then the white-hot core on top */}
      <path className="reap-lightning-glow" d={bolt.main} pathLength={1} />
      <path className="reap-lightning-core" d={bolt.main} pathLength={1} />
    </svg>
  );
};
