// ===================================================================
// XP FILL
// Splits an XP gain into the bar passes a level-up animation plays:
// fill to the top, wrap to empty at the next level, keep filling.
// ===================================================================

// --- TYPES ---
/** A level and the XP already banked inside it. */
export type XpPoint = { level: number; xp: number };

/** One pass of the bar inside a single level, as fractions of that level's goal. */
export type XpFillSegment = { level: number; from: number; to: number };

// --- HELPERS ---
/** Fraction of a level's goal, clamped to 0..1 (a goal of 0 means the cap: full). */
const fractionOf = (xp: number, goal: number) => goal > 0 ? Math.min(1, Math.max(0, xp / goal)) : 1;

// --- SEGMENTS ---
/**
 * The passes from `start` to `end`: the starting level fills to full, each
 * level crossed fills from empty to full, and the final level fills to its
 * banked XP. `goalOf` is the XP needed to leave a level (0 at the cap).
 */
export function xpFillSegments(start: XpPoint, end: XpPoint, goalOf: (level: number) => number): XpFillSegment[] {
  if (end.level <= start.level) {
    const goal = goalOf(end.level);
    return [{ level: end.level, from: fractionOf(Math.min(start.xp, end.xp), goal), to: fractionOf(end.xp, goal) }];
  }
  const segments: XpFillSegment[] = [{ level: start.level, from: fractionOf(start.xp, goalOf(start.level)), to: 1 }];
  for (let level = start.level + 1; level < end.level; level++) segments.push({ level, from: 0, to: 1 });
  segments.push({ level: end.level, from: 0, to: fractionOf(end.xp, goalOf(end.level)) });
  return segments;
}
