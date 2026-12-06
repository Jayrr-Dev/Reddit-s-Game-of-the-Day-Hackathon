// ===================================================================
// KEY ART
// The title screen's backdrop, drawn as one SVG: a blood-red sunset.
// Colours come from the theme tokens. The castle, the far hills, the cast
// (villain and Sins) and their ridge live in TitleCast, framed with the
// logo so they look the same on every screen.
// The scene is anchored to its bottom edge and cropped to fill, so it
// works in a tall phone box and a wide desktop box alike.
// ===================================================================

// --- CONSTANTS ---
/** Gradient ids (unique to this SVG). */
const SKY_ID = 'key-art-sky';
const SUN_ID = 'key-art-sun';

// --- COMPONENT ---
/** Draws the title scene; purely decorative. */
export const KeyArt = () => (
  <svg
    className="h-full w-full"
    viewBox="0 0 360 240"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id={SKY_ID} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--color-surface)' }} />
        <stop offset="0.45" style={{ stopColor: 'var(--color-blood)' }} />
        <stop offset="0.85" style={{ stopColor: 'var(--color-wrath)' }} />
      </linearGradient>
      <radialGradient id={SUN_ID} cx="0.5" cy="0.75" r="0.45">
        <stop offset="0" style={{ stopColor: 'var(--color-accent-hover)' }} />
        <stop
          offset="1"
          style={{ stopColor: 'var(--color-accent)', stopOpacity: 0 }}
        />
      </radialGradient>
    </defs>
    {/* SKY AND SUN */}
    <rect width="360" height="240" fill={`url(#${SKY_ID})`} />
    <rect width="360" height="240" fill={`url(#${SUN_ID})`} />
  </svg>
);
