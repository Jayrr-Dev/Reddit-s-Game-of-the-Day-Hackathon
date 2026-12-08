import type { SkillPick } from '../../../shared/game/skills';
import { SKILL_ICONS } from '../../content/skillIcons';

// --- SIZING ---
// Callers draw the glyph in a 24-unit box; the artwork is 512 units wide.
const CALLER_BOX = 24;
const ART_BOX = 512;
// The art fills its box to the corners, so it is shrunk to sit inside the
// round node plate instead of poking through the rim.
const INSET = 0.8;
const SCALE = (CALLER_BOX * INSET) / ART_BOX;
const OFFSET = (CALLER_BOX * (1 - INSET)) / 2;

/** One skill's silhouette from the shared icon set, at node and popover sizes. */
export function SkillGlyph({ pick, legacySkirmisher = false }: { pick: SkillPick; legacySkirmisher?: boolean | undefined }) {
  if (!legacySkirmisher && pick.branch === 0 && pick.tier === 2 && pick.slot === 1) {
    return <g className="cs-skill-glyph" data-skill-icon="defensive-maneuvers" aria-hidden="true">
      <path fillRule="evenodd" d="M8 4.5 15 2l7 2.5v5.2c0 5.8-3 9.4-7 12.3-4-2.9-7-6.5-7-12.3V4.5Zm2.4 1.6v3.6c0 4.3 2 7.2 4.6 9.5 2.6-2.3 4.6-5.2 4.6-9.5V6.1L15 4.5l-4.6 1.6Z"/>
      <path d="M2 7h4v2H2zM.5 11h5.5v2H.5zM3 15h4v2H3zM14 7h2v3h2v2h-2v3h-2v-3h-2v-2h2z"/>
    </g>;
  }
  if (pick.branch === 2 && pick.tier === 0 && pick.slot === 0) {
    return <g className="cs-skill-glyph" data-range-skill-icon="bow-and-magic" aria-hidden="true">
      <path d="M4 3.8c7.2 1 11.4 5.2 12.4 12.4l-1.5.2C14 10.1 10.1 6.2 3.8 5.3zM4.1 4.5l10.7 10.7-1 1L3.1 5.5z"/>
      <path d="M4.3 16.7l10.4-9.6 1.1 1.2-10.4 9.6L3 19zM13.1 6.6l4.4-1-1.4 4.3zM19.8 11l1.1 3.1L24 15.3l-3.1 1.1-1.1 3.1-1.2-3.1-3.1-1.1 3.1-1.2zM14.3 18l.6 1.7 1.7.6-1.7.7-.6 1.7-.7-1.7-1.7-.7 1.7-.6z"/>
    </g>;
  }
  const icon = SKILL_ICONS[`${pick.branch}-${pick.tier}-${pick.slot}`];
  if (!icon) return null;
  return (
    <path
      className="cs-skill-glyph"
      transform={`translate(${OFFSET} ${OFFSET}) scale(${SCALE})`}
      d={icon.path}
      stroke="none"
      aria-hidden="true"
    />
  );
}
