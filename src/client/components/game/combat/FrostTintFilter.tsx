// ===================================================================
// FROST TINT FILTER
// The hidden SVG filter that turns a frozen unit's sprite bluer as its
// Frost stacks rise (the maths lives in content/frostTint.ts). Renders
// nothing at 0 Frost, so the tint clears the moment Frost thaws.
// ===================================================================

import { frostFilterIdOf, frostTintMatrix } from '../../../content/frostTint';

// --- TYPES ---
type FrostTintFilterProps = {
  /** The unit's uid, so each unit's filter id is unique on the field. */
  uid: number;
  /** The unit's current Frost stacks. */
  stacks: number;
};

// --- COMPONENT ---
/** The zero-size SVG holding one unit's Frost colour matrix. */
export const FrostTintFilter = ({ uid, stacks }: FrostTintFilterProps) => {
  if (stacks <= 0) return null;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute size-0">
      <filter id={frostFilterIdOf(uid)} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={frostTintMatrix(stacks).join(' ')} />
      </filter>
    </svg>
  );
};
