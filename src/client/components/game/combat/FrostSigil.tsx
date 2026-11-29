// ===================================================================
// FROST SIGIL
// Frost's mark: a ringed six-armed snowflake on a 10 x 10 box, drawn in
// currentColor. Worn by a frozen unit (FrostAura), the way HexSigil is.
// ===================================================================

// --- CONSTANTS ---
/** The six arm angles (degrees). */
const ARM_ANGLES = [0, 60, 120, 180, 240, 300] as const;

// --- COMPONENT ---
/** Renders the sigil's strokes (place inside an svg with viewBox 0 0 10 10). */
export const FrostSigil = () => (
  <g fill="none" stroke="currentColor" strokeWidth="0.5" strokeLinecap="round">
    <circle cx="5" cy="5" r="4.4" strokeDasharray="0.5 0.7" />
    {ARM_ANGLES.map((angle) => (
      <g key={angle} transform={`rotate(${angle} 5 5)`}>
        {/* ARM: a spoke with a V-shaped barb near its tip */}
        <path d="M5 5V1.6M3.9 2.3 5 3.2 6.1 2.3" />
      </g>
    ))}
  </g>
);
