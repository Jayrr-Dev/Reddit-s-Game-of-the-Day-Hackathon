// ===================================================================
// BATTLEFIELD
// Where heroes stand. The field is a grid BATTLEFIELD_COLUMNS wide and
// BATTLEFIELD_ROWS deep (nearest first: the Front line, the Backline,
// the Horizon); each hero fills `size` neighbouring columns in one row.
// A hero with `backCols` (a boss) stands in its row and also fills
// those columns of the row behind it, so its footprint can be any shape
// (a T: a whole row plus the centre behind it). Forced movement moves
// the whole footprint when its destination fits.
//
// RULES (every move shifts by whole rows, never sideways on its own)
//   - Melee cards hit the front row only. Reach cards, curses and Hex
//     hit any hero (Range and Magic shots into the Horizon may miss:
//     see Out of Range in combat.ts).
//   - A pull drags a hero one row nearer, into its own columns. If
//     someone stands there, that row slides sideways to make room, so a
//     pull only fails when that row has no space left. A push is the
//     mirror image: one row farther.
//   - A new horde marches in one row behind its home row as far as it
//     has room (melee in the Backline, ranged on the Horizon). At the
//     end of each heroes' turn, every displaced hero steps one
//     row toward it if there is room.
//   - Charge: with the front row empty, the field closes in by up to
//     CHARGE_ROWS rows, until someone stands in the front row.
//   - Back Step: with someone in the front row, every hero with room
//     behind falls back BACK_STEP_ROWS row (a deep boss too, as a whole,
//     when there is a row behind its reach).
//   - Piercing chains to enemies farther back in the target's column.
// ===================================================================

import { isKemorHovering } from './kemor.ts';
import { hashSeed, nextInt } from './rng.ts';
import { regionalMovesOf } from './regionalHeroMoves.ts';
import { usesSniperTactics } from './sniperTactics.ts';
import { getCard, type CardId } from './cards.ts';
import { isCloaked } from './combatant.ts';
import { getHero } from './heroes.ts';
import {
  BATTLEFIELD_COLUMNS,
  RESERVE_SPOTS_PER_LINE,
  BASE_ROW_COUNT,
  BATTLEFIELD_ROWS,
  MAX_HERO_CELLS,
  ALOFT_REACHABLE_TYPES,
} from './rules.ts';
import { FEATURES } from './features.ts';
import { shuffle, type RngResult, type RngState } from './rng.ts';
import type {
  CardDef,
  CardType,
  HeroRow,
  HeroSize,
  HeroUnit,
  ObstacleRuin,
} from './types.ts';

// --- TYPES ---
/** A hero that has not been placed yet (no row or column). */
export type UnplacedHero = Omit<HeroUnit, 'row' | 'col'>;

/**
 * Which heroes a card may be aimed at:
 * - none:     the card needs no target
 * - front:    melee; front row only
 * - any:      Reach or a curse; any hero
 * - pullable: a hero already in the front row (the pull just doesn't move
 *             it), a hero past it with room one row nearer, or an
 *             immovable one past the front row (the pull fails
 *             on it, but the rest of the card still lands)
 * - pushable: a hero short of the last row with room one row farther,
 *             or an immovable one there (the push fails the same way)
 */
export type TargetRule = 'none' | 'frontline' | 'front' | 'backline' | 'aloft' | 'backlineOrAloft' | 'any' | 'pullable' | 'pushable' | 'meleePull';

// --- GEOMETRY ---

/** Left edges of the half-column cells occupied by a footprint. */
const spanOf = (col: number, size: number): number[] =>
  Array.from({ length: size * 2 }, (_, offset) => col + offset / 2);

/**
 * The rows in play, nearest first: all of BATTLEFIELD_ROWS with the
 * three-row flag on, else the first BASE_ROW_COUNT (read on each call,
 * so a test can flip the flag).
 */
export const activeRows = (): readonly HeroRow[] =>
  FEATURES.threeRowField
    ? BATTLEFIELD_ROWS
    : BATTLEFIELD_ROWS.slice(0, BASE_ROW_COUNT);

/** A row's depth: 0 for the front row, 1 for the next, and so on. */
export const rowDepth = (row: HeroRow): number => BATTLEFIELD_ROWS.indexOf(row);

/**
 * The row `steps` rows farther from the villain (negative: nearer), or
 * null when that runs off the field.
 */
export const rowShifted = (row: HeroRow, steps: number): HeroRow | null =>
  activeRows()[rowDepth(row) + steps] ?? null;

/** The farthest row's depth (Backline, or Midline with the flag off). */
const lastRowDepth = (): number => activeRows().length - 1;

/**
 * How many columns a hero fills. Since single-cell units (Sam,
 * 2026-12-07) only bosses and field obstacles (the city Wall) keep a
 * wide footprint; every other unit fills one cell. Runs issued before
 * that keep the catalog size (legacyWideUnits) so replays match.
 */
export const sizeOf = (unit: Pick<HeroUnit, 'heroId'> & Partial<Pick<HeroUnit, 'legacyWideUnits'>>): HeroSize => {
  const hero = getHero(unit.heroId);
  const keepsFootprint = unit.legacyWideUnits || hero.tier === 'boss' || hero.passives?.includes('obstacle');
  return keepsFootprint ? hero.size : 1;
};

/**
 * The column a unit is DRAWN from. A unit alone in its line is drawn
 * centred in that line, so a lone boss or hero doesn't hug one side;
 * with company, every unit keeps its own column. Drawing only: the
 * unit's real cells (targeting, movement) never change. Anchored units
 * are drawn at their actual column, even after a neighbor leaves.
 */
export const drawColumnOf = (
  unit: Pick<HeroUnit, 'uid' | 'row' | 'col' | 'heroId' | 'taxiarch' | 'taxiarchStar' | 'yulaelFlank'>,
  field: readonly Pick<HeroUnit, 'uid' | 'row'>[]
): number => {
  if (isAnchored(unit) || unit.taxiarch || unit.taxiarchStar || (unit.heroId === 'angelknightYulael' && unit.yulaelFlank)) return unit.col;
  const hasCompany = field.some((other) => other.uid !== unit.uid && other.row === unit.row);
  return hasCompany ? unit.col : (BATTLEFIELD_COLUMNS - sizeOf(unit)) / 2;
};

/** The back-row columns (offsets from its own) a front hero also fills. */
const backColsOf = (unit: Pick<HeroUnit, 'heroId' | 'ruthlessSun' | 'artusSupport'>): readonly number[] =>
  // Hovering Kemor occupies his own row, not the ground strip behind him.
  unit.artusSupport || isKemorHovering(unit) || unit.ruthlessSun === 3 ? [] : getHero(unit.heroId).backCols ?? [];

/** True for a hero that also fills cells in the row behind its own. */
export const isDeep = (unit: Pick<HeroUnit, 'heroId' | 'ruthlessSun' | 'artusSupport'>): boolean =>
  backColsOf(unit).length > 0;

/**
 * Only Anchored grants forced-movement immunity. Pin stops a unit moving itself,
 * but Push, Pull and Knockback still move it. Large footprints have to fit
 * their destination, but can still move.
 */
export const isImmovable = (unit: Pick<HeroUnit, 'heroId' | 'taxiarchStar'>): boolean => isAnchored(unit);

/** Innate resistance reduces each effect once, not each animation step. */
export const heavyOf = (unit: Pick<HeroUnit, 'heroId'> & Partial<Pick<HeroUnit, 'godlyPassive' | 'rioAirKit'>>): number => {
  const passives = getHero(unit.heroId).passives;
  return passives?.includes('heavy2') || unit.godlyPassive === 'heavy2' ? 2 : passives?.includes('heavy') || (unit.heroId === 'grandGriffon' && unit.rioAirKit) ? 1 : 0;
};

export const forcedDistance = (unit: Pick<HeroUnit, 'heroId'> & Partial<Pick<HeroUnit, 'godlyPassive' | 'rioAirKit'>>, amount: number): number =>
  Math.max(0, amount - heavyOf(unit));

/** True for a hero under Pin: it can't move itself (enemies can still move it). */
export const isPinned = (unit: { statuses?: Pick<HeroUnit['statuses'], 'pin'> }): boolean =>
  (unit.statuses?.pin ?? 0) > 0;

/** True for a city obstacle (Wall, Gate, Blockage): it never acts or moves. */
export const isObstacle = (unit: Pick<HeroUnit, 'heroId'>): boolean =>
  getHero(unit.heroId).passives?.includes('obstacle') ?? false;

/** The ruin a broken Wall or Gate leaves where it stood; other units leave none. */
export const ruinOf = (unit: HeroUnit): ObstacleRuin[] =>
  unit.heroId === 'wall' || unit.heroId === 'gate' ? [{ heroId: unit.heroId, row: unit.row, col: unit.col }] : [];

/** True for an obstacle with Intercept (the Wall): Range shots at the units behind it hit it instead. */
export const isInterceptor = (unit: Pick<HeroUnit, 'heroId'>): boolean =>
  getHero(unit.heroId).passives?.includes('intercept') ?? false;

/** True when some cell of `blocker` stands in front of `cell`: same column, a nearer row. */
const coversCell = (blocker: HeroUnit, cell: Cell): boolean =>
  cellsOf(blocker).some(block => Math.abs(block.col - cell.col) < 0.5 && rowDepth(block.row) < rowDepth(cell.row));

/** Living, placed obstacles other than `unit` itself. */
const standingObstacles = (heroes: readonly HeroUnit[], unit: HeroUnit): HeroUnit[] =>
  heroes.filter(other => other.uid !== unit.uid && other.hp > 0 && !other.inReserve && isObstacle(other));

/**
 * True for a hero standing behind a city obstacle in its own column: every
 * cell it fills has an obstacle in a nearer row. Melee and Range can't aim
 * at it (Magic arcs over). A Range shot can still be aimed past an
 * Intercepting Wall: the Wall takes it instead (see interceptorFor).
 */
export const isSheltered = (heroes: readonly HeroUnit[], unit: HeroUnit, type: CardType = 'melee'): boolean => {
  if (isObstacle(unit) || isAloft(unit)) return false;
  const cover = standingObstacles(heroes, unit).filter(other => type !== 'range' || !isInterceptor(other));
  return cover.length > 0 && cellsOf(unit).every(cell => cover.some(block => coversCell(block, cell)));
};

/** The Intercepting Wall in front of a hero, which takes a Range shot aimed at it. */
export const interceptorFor = (heroes: readonly HeroUnit[], unit: HeroUnit): HeroUnit | undefined =>
  isObstacle(unit) || isAloft(unit) ? undefined
    : standingObstacles(heroes, unit).find(other => isInterceptor(other) && cellsOf(unit).some(cell => coversCell(other, cell)));

/** True for an obstacle its own side can strike through (the Gate). */
const isPassable = (unit: Pick<HeroUnit, 'heroId'>): boolean =>
  getHero(unit.heroId).passives?.includes('passable') ?? false;

/**
 * True for a hero one line behind a Gate in its own column: it can make
 * its Melee moves past the Gate, as if it stood in the Frontline.
 */
export const strikesThroughGate = (heroes: readonly HeroUnit[], unit: HeroUnit): boolean =>
  !isObstacle(unit) && !isAloft(unit) && rowDepth(unit.row) === 1 &&
  standingObstacles(heroes, unit).some(gate => isPassable(gate) && cellsOf(unit).some(cell => coversCell(gate, cell)));

/** Card types an obstacle stops from reaching the units behind it. */
const SHELTER_BLOCKS: ReadonlySet<CardType> = new Set<CardType>(['melee', 'range']);

/**
 * True for an Anchored hero (the Ballista): no
 * pull or push moves it, and it holds its line when the villain
 * Charges, Back Steps or is knocked back. The rest of the field moves
 * around it (see fieldMovers).
 */
export const isAnchored = (unit: Pick<HeroUnit, 'heroId' | 'taxiarchStar'>): boolean =>
  !!unit.taxiarchStar || (getHero(unit.heroId).passives?.includes('anchored') ?? false);

/** True for a hero flown up into the sky (Aloft): out of Melee reach. */
export const isAloft = (unit: Pick<HeroUnit, 'statuses'>): boolean =>
  unit.statuses.aloft > 0;

/** Read the old one-step flag as a distance for ongoing fights. */
export const aloftApproachOf = (unit: Pick<HeroUnit, 'approachedAloft'>): number =>
  Number(unit.approachedAloft ?? 0);

/** Charge can close the gap, but the final point of Horizon always requires a Pull. */
export const aloftDistance = (aloft: number, approach = 0): number =>
  aloft > 0 ? Math.max(1, aloft - approach) : 0;

export const DEFAULT_ALOFT_HEIGHT = 2;
export const MAX_ALOFT_HEIGHT = 5;
export const clampAloftHeight = (height: number): number =>
  Number.isFinite(height) ? Math.max(1, Math.min(MAX_ALOFT_HEIGHT, Math.round(height))) : DEFAULT_ALOFT_HEIGHT;
export const aloftHeightOf = (unit: Pick<HeroUnit, 'aloftHeight' | 'aloftFlightHeight'>): number =>
  clampAloftHeight(unit.aloftFlightHeight ?? unit.aloftHeight ?? DEFAULT_ALOFT_HEIGHT);

type DistanceUnit = Pick<HeroUnit, 'row' | 'statuses' | 'approachedAloft' | 'unifiedAloft' | 'aloftHeight' | 'aloftFlightHeight' | 'aloftBaseRow'>;
const baseAirDepth = (unit: DistanceUnit): number => Math.min(lastRowDepth(), rowDepth(unit.aloftBaseRow ?? unit.row));
export const maxAloftDistanceOf = (unit: DistanceUnit): number => activeRows().length + aloftHeightOf(unit);

/** Ground distance is row + 1. Current Aloft adds its height, then approach closes that span. */
export const battleDistanceOf = (unit: DistanceUnit): number =>
  !isAloft(unit) ? rowDepth(unit.row) + 1 : unit.unifiedAloft
    ? Math.max(1, Math.min(maxAloftDistanceOf(unit), baseAirDepth(unit) + 1 + aloftHeightOf(unit) - aloftApproachOf(unit)))
    : aloftDistance(unit.statuses.aloft, aloftApproachOf(unit));

/** Relative moves collapse the distance without editing the airborne status or landing seat. */
export const shiftUnifiedAloft = (unit: HeroUnit, steps: number): HeroUnit => {
  if (!unit.unifiedAloft || !isAloft(unit)) return unit;
  const distance = Math.max(1, Math.min(maxAloftDistanceOf(unit), battleDistanceOf(unit) - steps));
  const approachedAloft = baseAirDepth(unit) + 1 + aloftHeightOf(unit) - distance;
  return aloftApproachOf(unit) === approachedAloft ? unit : { ...unit, approachedAloft };
};

/** Air has its own visual lane without moving the ground seat used for landing. */
export const combatRowOf = (unit: DistanceUnit): HeroRow =>
  !isAloft(unit) ? unit.row : activeRows()[Math.max(0, Math.min(lastRowDepth(),
    (unit.unifiedAloft ? baseAirDepth(unit) : lastRowDepth()) - aloftApproachOf(unit)))] ?? unit.row;

/**
 * True when a card of `type` can reach `unit`: anyone on the ground, and
 * a hero Aloft only for Range, Magic and Curse (ALOFT_REACHABLE_TYPES).
 */
export const canReach = (
  unit: Pick<HeroUnit, 'row' | 'statuses' | 'taxiarch' | 'taxiarchStar' | 'ruthlessSun'>,
  type: CardType
): boolean => unit.taxiarchStar || (unit.taxiarch?.landingCol !== undefined && isAloft(unit))
  ? type === 'range'
  : isKemorHovering(unit) && type === 'melee' ? unit.row === 'front' :
    !isAloft(unit) || ALOFT_REACHABLE_TYPES.has(type);

/** One battlefield cell. */
export type Cell = { row: HeroRow; col: number };

/** Rio's Horizon perch has no trailing ground cell until he moves into the field. */
const rioAtOuterEdge = (unit: Pick<HeroUnit, 'row' | 'rioDistantStart' | 'rioMidlineAirStart'>): boolean =>
  (unit.rioDistantStart === true || unit.rioMidlineAirStart === true) && rowDepth(unit.row) === lastRowDepth();

/** Every cell a hero fills where it stands: its row, plus any back reach. */
export const cellsOf = (
  unit: Pick<HeroUnit, 'heroId' | 'row' | 'col' | 'isFieldObject' | 'ruthlessSun' | 'rioDistantStart' | 'rioMidlineAirStart' | 'artusSupport'>
): Cell[] => unit.isFieldObject
  ? spanOf(unit.col, 1).filter(col => col >= 0 && col < BATTLEFIELD_COLUMNS).map(col => ({ row: unit.row, col }))
  : [
  ...spanOf(unit.col, sizeOf(unit)).map((col) => ({ row: unit.row, col })),
  ...(rioAtOuterEdge(unit) ? [] : backColsOf(unit))
    .flatMap((offset) => spanOf(unit.col + offset, 1))
    .map((col) => ({
      row: reachRowOf(unit),
      col,
    })),
];

/** The row a deep hero's reach fills: the one behind its own. */
const reachRowOf = (unit: Pick<HeroUnit, 'row'>): HeroRow =>
  rowShifted(unit.row, 1) ?? unit.row;

/**
 * The lane a Piercing hit goes through: a hero's middle lane (for a
 * two-wide hero, its first), so a pierce is always one column.
 */
const pierceLaneOf = (unit: HeroUnit): number =>
  unit.col + Math.floor(sizeOf(unit) - 0.5) / 2;

/**
 * Additional targets behind the primary, in any column, nearest first.
 * A deep hero counts once. Aloft heroes are out of reach.
 */
export const heroesPiercedPast = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  ownColumnOnly = false
): HeroUnit[] => {
  const preferredLane = pierceLaneOf(unit);
  const targetDepth = rowDepth(unit.row);
  // ANY COLUMN (Sam, 2026-12-05): every enemy deeper than the target can be pierced.
  // Nearest row first; within a row, the column closest to the target's lane first.
  return heroes.flatMap(other => {
    if (other.uid === unit.uid || other.hp <= 0 || other.inReserve || isCloaked(other) || isAloft(other)) return [];
    const cells = cellsOf(other);
    const depth = Math.min(...cells.map(cell => rowDepth(cell.row)));
    const laneGap = Math.min(...cells.map(cell => Math.abs(cell.col - preferredLane)));
    // Multi-pick cards (Dragonfire) pierce down each picked column, so picks never overlap.
    const inColumn = laneGap < 0.5 || cells.some(cell => spanOf(unit.col, sizeOf(unit)).includes(cell.col));
    return depth > targetDepth && (!ownColumnOnly || inColumn) ? [{ unit: other, depth, laneGap }] : [];
  }).sort((a, b) => a.depth - b.depth || a.laneGap - b.laneGap).map(entry => entry.unit);
};

/** The rows a hero stands in: its own, plus the one behind for a deep one. */
export const rowsOf = (unit: Pick<HeroUnit, 'heroId' | 'row' | 'rioDistantStart' | 'rioMidlineAirStart' | 'artusSupport'>): HeroRow[] =>
  isDeep(unit) && !rioAtOuterEdge(unit) ? [unit.row, reachRowOf(unit)] : [unit.row];

/** How many battlefield cells a hero fills. */
export const cellCountOf = (unit: Pick<HeroUnit, 'heroId' | 'isFieldObject' | 'artusSupport'> & { col?: number }): number =>
  unit.isFieldObject && unit.col !== undefined
    ? spanOf(unit.col, 1).filter(col => col >= 0 && col < BATTLEFIELD_COLUMNS).length / 2
    : sizeOf(unit) + backColsOf(unit).length;

/** Cells heroes may still fill before the field is full (MAX_HERO_CELLS). */
export const freeHeroCells = (heroes: readonly HeroUnit[]): number =>
  // Obstacles are scenery the horde hides behind: they never use up its cells.
  MAX_HERO_CELLS - heroes.reduce((cells, unit) => cells + (isObstacle(unit) ? 0 : cellCountOf(unit)), 0);

/**
 * Rows to try for a hero whose home is `home`: home first, then the
 * others by how far they are from it (the farther one first on a tie,
 * so overflow drifts out of reach rather than into it).
 */
const rowsByNearnessTo = (home: HeroRow): HeroRow[] =>
  [...activeRows()].sort(
    (a, b) =>
      Math.abs(rowDepth(a) - rowDepth(home)) -
        Math.abs(rowDepth(b) - rowDepth(home)) || rowDepth(b) - rowDepth(a)
  );

/** True when no hero (other than `ignoreUid`) stands in those columns. */
const isSpanOpen = (
  heroes: readonly HeroUnit[],
  row: HeroRow,
  span: readonly number[],
  ignoreUid = -1
): boolean =>
  heroes.every(
    (unit) =>
      unit.uid === ignoreUid ||
      // A hero in a reserve spot blocks no seat.
      unit.inReserve ||
      !cellsOf(unit).some((cell) => cell.row === row && span.includes(cell.col))
  );

/** True when no hero stands in this cell. */
export const isCellOpen = (heroes: readonly HeroUnit[], cell: Cell): boolean =>
  isSpanOpen(heroes, cell.row, [cell.col]);

/**
 * Columns to try, in order, by row and size. A lone front hero stands
 * centre stage, and back-row heroes start at the flanks so they are not
 * hidden (and pull-blocked) behind it.
 */
const PREFERRED_COLUMNS: Record<
  HeroRow,
  Record<HeroSize, readonly number[]>
> = {
  front: { 1: [1, 0, 2, 0.5, 1.5], 1.5: [0, 1.5, 0.5, 1], 2: [0, 1], 3: [0] },
  back: { 1: [0, 2, 1, 0.5, 1.5], 1.5: [1.5, 0, 1, 0.5], 2: [1, 0], 3: [0] },
  horizon: { 1: [1, 0, 2, 0.5, 1.5], 1.5: [0, 1.5, 0.5, 1], 2: [0, 1], 3: [0] },
};

/**
 * The first column where a hero of `size` fits in `row` (and, for a
 * deep hero, its `backCols` behind it are free too), or null.
 */
const firstOpenColumn = (
  heroes: readonly HeroUnit[],
  row: HeroRow,
  size: HeroSize,
  backCols: readonly number[] = [],
  centerBoss = false,
  edgeFirst = false
): number | null => {
  // An anchored engine takes a side column, so the rest of its line stays one open run
  // and a wide unit placed after it still fits beside it.
  const preferred = edgeFirst
    ? PREFERRED_COLUMNS[row][size].toSorted((a, b) => Math.abs(b - (BATTLEFIELD_COLUMNS - size) / 2) - Math.abs(a - (BATTLEFIELD_COLUMNS - size) / 2))
    : PREFERRED_COLUMNS[row][size];
  const center = (BATTLEFIELD_COLUMNS - size) / 2;
  const columns = centerBoss && preferred.includes(center)
    ? [center, ...preferred.filter((col) => col !== center)]
    : preferred;
  return columns.find(
    (col) =>
      col + size <= BATTLEFIELD_COLUMNS &&
      isSpanOpen(heroes, row, spanOf(col, size)) &&
      isSpanOpen(
        heroes,
        'back',
        backCols.flatMap((offset) => spanOf(col + offset, 1))
      )
  ) ?? null;
};

// --- FORMATION ---

/** Places one hero: its own row first, then the others, nearest first. */
const placeHero = (
  placed: readonly HeroUnit[],
  unit: UnplacedHero,
  entryRows?: readonly HeroRow[]
): HeroUnit => {
  const { row, tier } = getHero(unit.heroId);
  const backCols = backColsOf(unit);
  const size = sizeOf(unit);
  // An obstacle is built where it stands: the Frontline, whatever the formation.
  if (isObstacle(unit)) entryRows = activeRows();
  // Rio’s solo opening is the one deep boss placement at the outer edge; it uses only that row.
  if (unit.rioMidlineAirStart && rowDepth('back') < lastRowDepth()) {
    const col = firstOpenColumn(placed, 'back', size, undefined, true);
    if (col !== null) return { ...unit, row: 'back', col };
  }
  if (unit.rioDistantStart || unit.rioMidlineAirStart) {
    const far = activeRows()[lastRowDepth()]!;
    const col = firstOpenColumn(placed, far, size, undefined, true);
    if (col !== null) return { ...unit, row: far, col };
  }
  // Other deep heroes start in the front row (reaching back too).
  if (backCols?.length) {
    const col = firstOpenColumn(placed, 'front', size, backCols);
    return { ...unit, row: 'front', col: col ?? 0 };
  }
  for (const candidate of entryRows ?? rowsByNearnessTo(preferredRow(unit))) {
    const col = firstOpenColumn(placed, candidate, size, undefined, tier === 'boss', isAnchored(unit));
    if (col !== null) return { ...unit, row: candidate, col };
  }
  // Hordes are sized to fit, so this only guards against a bad catalog.
  return { ...unit, row, col: 0 };
};

/** True for a hero whose home is the front row (it closes in to fight). */
export const isMeleeMinded = (unit: Pick<HeroUnit, 'heroId'>): boolean =>
  getHero(unit.heroId).row === 'front';

/** Non-boss kits with both melee and magic use either close fighting line. */
export const usesHybridFormation = (unit: Pick<HeroUnit, 'heroId' | 'legacyFormation'>): boolean => {
  if (unit.legacyFormation) return false;
  const hero = getHero(unit.heroId);
  if (hero.tier === 'boss' || hero.backCols?.length) return false;
  const attacks = hero.moves.flatMap(move => move.effects.filter(effect => effect.kind === 'attack'));
  return attacks.some(attack => attack.type === 'melee') && attacks.some(attack => attack.type === 'magic');
};

/** A mobile Midline unit can hold Backline only if its chosen kit still reaches. */
export function canHoldBackline(heroId: HeroUnit['heroId'], region?: number): boolean {
  const def = getHero(heroId);
  if (!FEATURES.threeRowField || def.row !== 'back' || def.tier === 'boss' || def.tier === 'summon' ||
      def.trainingOnly || def.secondPhase || def.backCols?.length || def.passives?.includes('anchored') ||
      (def.archetype !== 'ranged' && def.archetype !== 'mage')) return false;
  const attacks = regionalMovesOf(heroId, def, region).flatMap(move => move.effects)
    .filter(effect => effect.kind === 'attack');
  return attacks.length > 0 && !attacks.some(effect => effect.type === 'melee') &&
    attacks.some(effect => effect.maxRange === undefined || effect.maxRange > rowDepth('horizon'));
}

/** The roll never advances the gameplay RNG, and movement does not roll again. */
/** Recovery/ward-first units should keep their distance, even with a light fallback attack. */
const BACKLINE_SUPPORTS: ReadonlySet<HeroUnit['heroId']> = new Set([
  'bard', 'priest', 'hearthPriest', 'druid', 'choirNun', 'runePriest', 'starCleric',
  'sunPriest', 'dragonTamer', 'angelArcher',
]);

export function assignRangedHome(unit: UnplacedHero, seed: RngState): UnplacedHero {
  if (usesSniperTactics(unit, getHero(unit.heroId)) && FEATURES.threeRowField) return { ...unit, rangedHomeRow: 'horizon' };
  if (unit.regionalMoveRegion === undefined) return unit;
  if ((unit.heroId === 'wolfCentaur' && unit.regionalMoveRegion === 2) || BACKLINE_SUPPORTS.has(unit.heroId)) {
    return { ...unit, rangedHomeRow: FEATURES.threeRowField ? 'horizon' : 'back' };
  }
  // Longrange makes the Musketeer stronger from Backline, so it always favors Backline.

  if (!canHoldBackline(unit.heroId, unit.regionalMoveRegion)) return unit;
  const [roll] = nextInt(hashSeed('ranged-home:' + seed + ':' + unit.uid + ':' + unit.heroId), 2);
  return { ...unit, rangedHomeRow: roll === 0 ? 'back' : 'horizon' };
}

/** A wave can pin a defender's home line (v158 Wall Breach: Officer and Tank in the Midline, siege in the Backline). */
export function withPinnedHome(unit: UnplacedHero, row: 'back' | 'horizon' | undefined): UnplacedHero {
  return row ? { ...unit, rangedHomeRow: row } : unit;
}

/** Preferred fighting row, clamped to the rows available in this battle. */
export const preferredRow = (unit: Pick<HeroUnit, 'heroId' | 'phase' | 'legacyFormation' | 'rangedHomeRow' | 'artusSupport' | 'artusTookOver'> & Partial<Pick<HeroUnit, 'row'>>): HeroRow => {
  const hero = getHero(unit.heroId);
  const home = unit.artusSupport ? (unit.artusTookOver ? 'front' : unit.rangedHomeRow ?? 'horizon') : usesHybridFormation(unit) ? (unit.row === 'front' ? 'front' : 'back')
    : unit.phase === 2 ? hero.secondPhase?.row ?? hero.row : unit.rangedHomeRow ?? hero.row;
  return activeRows()[Math.min(rowDepth(home), lastRowDepth())]!;
};

/** Move a transforming boss to its new home without overlapping another unit. */
export function takePhaseSeat(field: readonly HeroUnit[], unit: HeroUnit): HeroUnit {
  const row = preferredRow(unit);
  const size = sizeOf(unit);
  const otherUnits = field.filter(hero => hero.uid !== unit.uid);
  const col = firstOpenColumn(otherUnits, row, size, undefined, true);
  return col === null ? unit : { ...unit, row, col, inReserve: false };
}

/** Positive behind home, negative in front of it. */
const rowsBehindHome = (unit: HeroUnit): number =>
  rowDepth(unit.row) - rowDepth(preferredRow(unit));

/**
 * An Anchored hero (the Ballista) is set up on the farthest row it has
 * room on before the march.
 */
const anchorFarBack = (heroes: HeroUnit[], uid: number): HeroUnit[] => {
  let field = heroes;
  // Imperative: step it back a row at a time until it can't go farther
  // (that row's heroes slide aside for it, as for a push).
  for (let step = 0; step < BATTLEFIELD_ROWS.length; step += 1) {
    const moved = moveRows(field, uid, 1, true);
    if (moved === field) break;
    field = moved;
  }
  return field;
};

/**
 * A new horde marches in from afar: every hero placed at its home row
 * drops one row back while that row has room. Anchored heroes set up on
 * the farthest row first, then the farthest homes go (ranged onto the
 * Horizon, freeing the Backline for the melee), then uid order.
 * Imperative: each move changes the room left for the next.
 */
const marchInFromAfar = (heroes: HeroUnit[]): HeroUnit[] => {
  const order = [...heroes].sort(
    (a, b) =>
      Number(isAnchored(b)) - Number(isAnchored(a)) ||
      rowDepth(preferredRow(b)) - rowDepth(preferredRow(a)) ||
      a.uid - b.uid
  );
  let field = heroes;
  for (const unit of order) {
    const current = field.find((hero) => hero.uid === unit.uid);
    // Obstacles are already standing when the defenders march in.
    if (current && isObstacle(current)) continue;
    if (current && isAnchored(current))
      field = anchorFarBack(field, current.uid);
    else if (
      current &&
      getHero(current.heroId).tier !== 'boss' && !isDeep(current) &&
      rowsBehindHome(current) === 0 &&
      canPush(field, current, 1, false)
    )
      field = pushHero(field, current.uid, 1, false, true);
  }
  return field;
};

/**
 * Lines a horde up on the battlefield. Everyone first takes their home
 * row (big heroes placed first so they always find room), then each
 * drops one row back as far as there is room, so a new wave starts out
 * of melee reach. The result keeps the original order (uids).
 */
export const formUp = (
  units: readonly UnplacedHero[],
  formation: 'march' | 'furthest' | 'home' = 'march',
  occupied: readonly HeroUnit[] = [],
  frontSloth = false,
): HeroUnit[] => {
  // Replacement waves enter at maximum distance, spilling into nearer rows.
  const entryRows =
    formation === 'furthest' ? activeRows().toReversed() : undefined;
  const leads = (unit: UnplacedHero) => frontSloth && unit.heroId === 'sloth';
  // Obstacles take their Frontline seats before anyone else. Anchored siege engines
  // come next: they never walk, so a wide Officer seated first would strand them on a nearer line.
  const bySizeDesc = [...units].sort((a, b) => Number(leads(b)) - Number(leads(a)) ||
    Number(isObstacle(b)) - Number(isObstacle(a)) || Number(isAnchored(b)) - Number(isAnchored(a)) ||
    cellCountOf(b) - cellCountOf(a));
  const placed = bySizeDesc.reduce<HeroUnit[]>(
    (field, unit) => [...field, placeHero(field, unit, leads(unit) ? ['front', 'back', 'horizon'] : entryRows)],
    [...occupied]
  );
  const ordered = units.map(
    (unit) =>
      placed.find((hero) => hero.uid === unit.uid) ?? placeHero([], unit)
  );
  return formation === 'march' ? marchInFromAfar(ordered) : ordered;
};

/**
 * The row a hero would stand in `steps` rows away, or null when it (or a
 * deep hero's reach, one row behind) would run off the field.
 */
const shiftedRowOf = (unit: HeroUnit, steps: number): HeroRow | null => {
  const row = rowShifted(unit.row, steps);
  if (row === null || !isDeep(unit)) return row;
  return rowShifted(row, 1) === null ? null : row;
};

/**
 * Shifts every hero `steps` rows (negative: nearer), keeping columns.
 * The caller makes sure nobody runs off the field; anyone who would
 * (a deep boss whose reach has no row) just stays put.
 */
const shiftField = (heroes: readonly HeroUnit[], steps: number): HeroUnit[] =>
  heroes.map((unit) => {
    const row = shiftedRowOf(unit, steps);
    return row === null ? unit : { ...unit, row };
  });

/** Whether the whole footprint fits in a different row without shifting columns. */
const wholeRowFits = (heroes: readonly HeroUnit[], unit: HeroUnit, row: HeroRow | null): boolean => {
  if (!row || row === unit.row || (isDeep(unit) && !rowShifted(row, 1))) return false;
  const taken = heroes.filter(hero => hero.uid !== unit.uid).flatMap(cellsOf);
  return cellsOf({ ...unit, row }).every(cell => !taken.some(t => t.row === cell.row && t.col === cell.col));
};

/** Moves a footprint as a whole when its destination fits. */
const shiftWhole = (
  heroes: HeroUnit[],
  uid: number,
  steps: number
): HeroUnit[] => {
  const unit = heroes.find((hero) => hero.uid === uid);
  const row = unit && shiftedRowOf(unit, steps);
  if (!unit || !row || !wholeRowFits(heroes, unit, row)) return heroes;
  return heroes.map(hero => hero.uid === uid ? { ...unit, row, inReserve: false } : hero);
};

/** The depth of the nearest row anyone stands in (0: the front row). */
const nearestDepth = (heroes: readonly HeroUnit[]): number =>
  Math.min(...heroes.map((unit) => rowDepth(unit.row)));

/**
 * Who moves when the villain Charges, Back Steps or is knocked back:
 * grounded heroes, except Anchored ones. When only Anchored or Pinned
 * grounded heroes remain, they move too, so the villain can always
 * close in on the last one (a lone Ballista on Backline would otherwise
 * be out of Melee reach for good). Walls, Gates and Blockages never
 * move: they stay put when the villain Back Steps or is knocked back.
 */
const fieldMovers = (heroes: readonly HeroUnit[], obstaclesMove = false, includePinned = false): HeroUnit[] => {
  const grounded = heroes.filter(unit => !unit.isFieldObject && !isAloft(unit) && !isObstacle(unit));
  const unanchored = grounded.filter(unit => !isAnchored(unit) && (includePinned || !isPinned(unit)));
  const movers = unanchored.length > 0 ? unanchored : grounded;
  // KNOCKBACK (Sam, 2026-12-08): the villain is thrown back but the Wall stays where it was built,
  // so on this relative field it falls back too instead of following the villain.
  return obstaclesMove ? [...movers, ...heroes.filter(unit => !unit.isFieldObject && isObstacle(unit))] : movers;
};

/**
 * One hero moves `steps` rows with the field, going around whoever
 * holds its spot: it keeps its columns when they are free, else slides
 * in beside them (that row shifts over to make room), else moves fewer
 * rows, else stays. Imperative: tries the nearest fit first.
 */
const shiftAround = (
  heroes: HeroUnit[],
  uid: number,
  steps: number
): HeroUnit[] => {
  for (let rows = Math.abs(steps); rows > 0; rows -= 1) {
    const delta = Math.sign(steps) * rows;
    const kept = shiftWhole(heroes, uid, delta);
    if (kept !== heroes) return kept;
    const slid = moveRows(heroes, uid, delta, true);
    if (slid !== heroes) return slid;
  }
  return heroes;
};

/**
 * Charge: when the front row is empty, the field closes in by up to
 * `maxRows` rows, stopping once someone stands in the front row (a
 * field on the Horizon only, with maxRows 2, lands in the front row).
 * Anchored heroes hold their line and the rest go around them,
 * nearest first so each row ahead is already clear.
 */
export const stepForward = (
  heroes: readonly HeroUnit[],
  maxRows: number
): HeroUnit[] => {
  if (heroes.length === 0) return [...heroes];
  const movers = fieldMovers(heroes);
  if (movers.length === 0) return [...heroes];
  const steps = -Math.min(maxRows, nearestDepth(movers));
  if (movers.length === heroes.length) return shiftField(heroes, steps);
  const nearestFirst = movers.toSorted(
    (a, b) => rowDepth(a.row) - rowDepth(b.row)
  );
  return nearestFirst.reduce(
    (field, unit) => shiftAround(field, unit.uid, steps),
    [...heroes]
  );
};

// --- SUMMONS ---

/**
 * Where `count` summoned heroes of `size` would stand: open columns in
 * the rows the summoner stands in (its own row first), nearest to it
 * first (left wins a tie). Fewer than `count` when those rows run out
 * of room or the heroes would fill more than MAX_HERO_CELLS cells.
 * Imperative: each seat taken changes the room left for the next.
 */
export const summonSeats = (
  heroes: readonly HeroUnit[],
  summoner: HeroUnit,
  size: HeroSize,
  count: number
): Cell[] => {
  const centre = summoner.col + (sizeOf(summoner) - 1) / 2;
  const byNearness = startColumns(size).sort(
    (a, b) => Math.abs(a - centre) - Math.abs(b - centre) || a - b
  );
  const seats: Cell[] = [];
  const wanted = Math.min(count, Math.floor(freeHeroCells(heroes) / size));
  for (const row of rowsOf(summoner)) {
    for (const col of byNearness) {
      if (seats.length >= wanted) return seats;
      const span = spanOf(col, size);
      const isTaken = seats.some(
        (seat) =>
          seat.row === row &&
          spanOf(seat.col, size).some((cell) => span.includes(cell))
      );
      if (!isTaken && isSpanOpen(heroes, row, span)) seats.push({ row, col });
    }
  }
  return seats;
};

// --- MOVEMENT ---

/** Where each hero of one row stands: uid -> leftmost column. */
type Seating = Map<number, number>;

/** Every leftmost column a hero of `size` can take. */
const startColumns = (size: HeroSize): number[] =>
  Array.from({ length: (BATTLEFIELD_COLUMNS - size) * 2 + 1 }, (_, i) => i / 2);

/**
 * True when no two seated heroes share a column, and none stands in a
 * `blocked` column (held by a boss that cannot slide).
 */
const isSeatingValid = (
  seats: readonly { col: number; size: number }[],
  blocked: readonly number[] = []
): boolean => {
  const cells = seats.flatMap(({ col, size }) => spanOf(col, size));
  return (
    new Set(cells).size === cells.length &&
    cells.every((col) => !blocked.includes(col))
  );
};

/** Every way to give each hero in `units` a leftmost column. */
const allSeatings = (
  units: readonly HeroUnit[]
): { uid: number; col: number; size: number }[][] =>
  units.reduce<{ uid: number; col: number; size: number }[][]>(
    (options, unit) =>
      options.flatMap((seated) =>
        startColumns(sizeOf(unit)).map((col) => [
          ...seated,
          { uid: unit.uid, col, size: sizeOf(unit) },
        ])
      ),
    [[]]
  );

/** True when the heroes already in the row keep their left-to-right order. */
const keepsOrder = (
  seats: readonly { uid: number; col: number }[],
  rowOrder: readonly number[]
): boolean => {
  const cols = rowOrder.map(
    (uid) => seats.find((seat) => seat.uid === uid)?.col ?? 0
  );
  return cols.every(
    (col, index) => index === 0 || col > (cols[index - 1] ?? 0)
  );
};

/**
 * How the hero would be seated if it moved to `row`: it keeps
 * its own columns when it can, and that row's heroes slide sideways to
 * make room, never passing each other. Picks the seating that moves
 * everyone the least (moving the hero itself costs most, so it shifts
 * only when it must). Returns
 * null when the other row has no room at all.
 * Brute force on purpose: a row is 3 columns and at most 3 heroes, so
 * there are only a few dozen seatings to try.
 */
const holdsColumn = (unit: HeroUnit): boolean =>
  isImmovable(unit) || isDeep(unit) || getHero(unit.heroId).tier === 'boss';

const seatInRow = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  row: HeroRow | null,
  flightLanding = false
): Seating | null => {
  if ((!flightLanding && isDeep(unit)) || row === null || row === unit.row) return null;
  const rowHeroes = heroes
    .filter(
      (other) => other.row === row && !holdsColumn(other) && !other.inReserve
    )
    .sort((a, b) => a.col - b.col);
  // Other bosses stay in their presentation column; a targeted move can still move them.
  const blocked = heroes
    .filter((other) => other.uid !== unit.uid && holdsColumn(other))
    .flatMap(cellsOf)
    .filter((cell) => cell.row === row)
    .map((cell) => cell.col);
  const rowOrder = rowHeroes.map((hero) => hero.uid);
  const movers = [unit, ...rowHeroes];
  const startOf = new Map(movers.map((hero) => [hero.uid, hero.col]));
  /** Columns moved, with the moving hero's own shift weighted heavily. */
  const costOf = (seats: readonly { uid: number; col: number }[]) =>
    seats.reduce(
      (total, { uid, col }) =>
        total +
        Math.abs(col - (startOf.get(uid) ?? col)) * (uid === unit.uid ? 10 : 1),
      0
    );
  const best = allSeatings(movers)
    .filter(
      (seats) => isSeatingValid(seats, blocked) && keepsOrder(seats, rowOrder)
    )
    .reduce<{ uid: number; col: number }[] | null>(
      (cheapest, seats) =>
        cheapest === null || costOf(seats) < costOf(cheapest)
          ? seats
          : cheapest,
      null
    );
  return best && new Map(best.map(({ uid, col }) => [uid, col]));
};

/**
 * The reserve spot a forced move into a full `row` would use: the hero
 * keeps its columns (pulled in range of the grid), or null when the
 * row's reserve spots are all taken.
 */
const reserveColumn = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  row: HeroRow | null,
  flightLanding = false
): number | null => {
  if ((!flightLanding && isDeep(unit)) || row === null || row === unit.row) return null;
  const taken = heroes.filter(
    (other) => other.uid !== unit.uid && other.row === row && other.inReserve
  ).length;
  if (taken >= RESERVE_SPOTS_PER_LINE) return null;
  return Math.min(Math.max(unit.col, 0), BATTLEFIELD_COLUMNS - sizeOf(unit));
};

/** True when a forced move can put this hero in `row` (a seat or a reserve spot). */
const hasRoomIn = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  row: HeroRow | null
): boolean =>
  isDeep(unit) ? wholeRowFits(heroes, unit, row)
    : seatInRow(heroes, unit, row) !== null || reserveColumn(heroes, unit, row) !== null;

/** Exchange two actual anchors atomically; neither old footprint blocks the other. */
export function shufflePair(field: readonly HeroUnit[], first: HeroUnit, second: HeroUnit): [HeroUnit, HeroUnit] | undefined {
  if (first.uid === second.uid || [first, second].some(unit => unit.hp <= 0 || unit.inReserve || isAloft(unit) || isImmovable(unit))) return;
  if (first.row === second.row && first.col === second.col) return;
  const a = { ...first, row: second.row, col: second.col };
  const b = { ...second, row: first.row, col: first.col };
  if ([a, b].some(unit => isDeep(unit) && !rowShifted(unit.row, 1))) return;
  const key = ({ row, col }: Cell) => row + ':' + col;
  const occupied = new Set(field.filter(unit => unit.hp > 0 && !unit.inReserve && unit.uid !== a.uid && unit.uid !== b.uid).flatMap(cellsOf).map(key));
  for (const cell of [...cellsOf(a), ...cellsOf(b)]) {
    const id = key(cell);
    if (cell.col < 0 || cell.col >= BATTLEFIELD_COLUMNS || occupied.has(id)) return;
    occupied.add(id);
  }
  return [a, b];
}

/** Randomize the occupied anchors together, maximizing the number of legal moves. */
export function shuffleBoard(field: readonly HeroUnit[], enemies: readonly HeroUnit[], rng: RngState): RngResult<HeroUnit[]> {
  const eligible = enemies.filter(unit => !isAloft(unit) && !isImmovable(unit));
  if (eligible.length < 2) return [[], rng];
  const [seats, next] = shuffle(rng, eligible);
  const moving = new Set(eligible.map(unit => unit.uid));
  const bit = ({ row, col }: Cell) => 1 << (2 * (rowDepth(row) * BATTLEFIELD_COLUMNS + col));
  const fixed = field.filter(unit => unit.hp > 0 && !unit.inReserve && !moving.has(unit.uid))
    .flatMap(cellsOf).reduce((mask, cell) => mask | bit(cell), 0);
  // Equal footprints can rotate through a random cycle in one pass.
  // Validate the current layout first so reserved/odd slots never get reused illegally.
  const first = seats[0]!;
  const footprint = (unit: HeroUnit) => sizeOf(unit) + ':' + backColsOf(unit).join(',');
  const shape = footprint(first);
  const canRotate = eligible.every(unit => footprint(unit) === shape);
  if (canRotate) {
    let placedMask = fixed;
    const legal = seats.every(unit => {
      const cells = cellsOf(unit);
      if ((isDeep(unit) && !rowShifted(unit.row, 1)) ||
          cells.some(cell => cell.col < 0 || cell.col >= BATTLEFIELD_COLUMNS || (placedMask & bit(cell)))) return false;
      placedMask |= cells.reduce((occupied, cell) => occupied | bit(cell), 0);
      return true;
    });
    if (legal) return [seats.map((unit, i) => {
      const nextSeat = seats[(i + 1) % seats.length]!;
      return { ...unit, row: nextSeat.row, col: nextSeat.col };
    }), next];
  }
  const options = eligible.map(unit => seats.flatMap((seat, index) => {
    const moved = seat.uid !== unit.uid;
    const placed = moved ? { ...unit, row: seat.row, col: seat.col } : unit;
    const cells = cellsOf(placed);
    if ((isDeep(placed) && !rowShifted(placed.row, 1)) ||
        cells.some(cell => cell.col < 0 || cell.col >= BATTLEFIELD_COLUMNS)) return [];
    const mask = cells.reduce((used, cell) => used | bit(cell), 0);
    return mask & fixed ? [] : [{ placed, moved, mask, seat: 1 << index }];
  }).sort((a, b) => Number(b.moved) - Number(a.moved)))
    .sort((a, b) => a.length - b.length);
  let best: HeroUnit[] = [];
  const moved: HeroUnit[] = [];
  const strongestVisit = new Map<number, number>();
  const seatStates = 2 ** eligible.length;
  const search = (index: number, used: number, occupied: number): boolean => {
    if (moved.length + options.length - index <= best.length) return false;
    if (index === options.length) {
      best = [...moved];
      return best.length === options.length;
    }
    // The chosen-unit count is implicit in the anchor mask. A weaker
    // visit to the same occupied cells and seats cannot improve the result.
    const key = occupied * seatStates + used;
    if ((strongestVisit.get(key) ?? -1) >= moved.length) return false;
    strongestVisit.set(key, moved.length);
    for (const choice of options[index]!) {
      if ((used & choice.seat) || (occupied & choice.mask)) continue;
      if (choice.moved) moved.push(choice.placed);
      const done = search(index + 1, used | choice.seat, occupied | choice.mask);
      if (choice.moved) moved.pop();
      if (done) return true;
    }
    return false;
  };
  search(0, 0, fixed);
  return [best, best.length ? next : rng];
}

/** Open positions a forced relocation can reach, keeping every other unit in place. */
export const displacementDestinations = (heroes: readonly HeroUnit[], unit: HeroUnit): HeroUnit[] => {
  if (unit.hp <= 0 || isImmovable(unit)) return [];
  const occupied = new Set(heroes.filter(other => other.uid !== unit.uid && other.hp > 0 && !other.inReserve)
    .flatMap(cellsOf).map(cell => cell.row + ':' + cell.col));
  const hasCompany = heroes.some(other => other.uid !== unit.uid && other.hp > 0 && other.row === unit.row);
  return activeRows().flatMap(row => {
    if (isDeep(unit) && !rowShifted(row, 1)) return [];
    // A lone unit is drawn in the middle of its row, so shifting its column there would look like a no-op.
    if (row === unit.row && !unit.inReserve && !hasCompany) return [];
    return PREFERRED_COLUMNS[row][sizeOf(unit)].flatMap(col => {
      if (row === unit.row && col === unit.col && !unit.inReserve) return [];
      const seat = { ...unit, row, col, inReserve: false };
      return cellsOf(seat).every(cell => !occupied.has(cell.row + ':' + cell.col)) ? [seat] : [];
    });
  });
};

/** Place a flying unit on the ground using the normal flight landing seats. */
const landAloftUnit = (heroes: HeroUnit[], unit: HeroUnit, row: HeroRow): HeroUnit[] => {
  const land = { ...unit, row, approachedAloft: 0, ...(unit.unifiedAloft && { aloftBaseRow: undefined, aloftFlightHeight: undefined }), ...(unit.rioAloftLightning && !unit.rioLingeringLightning && { rioTwinLightning: undefined }), statuses: { ...unit.statuses, aloft: 0 } };
  if (row === unit.row) return heroes.map(hero => hero.uid === unit.uid ? land : hero);
  const seats = seatInRow(heroes, unit, row, true);
  const reserve = seats ? null : reserveColumn(heroes, unit, row, true);
  if (!seats && reserve === null) return heroes;
  return heroes.map(hero => {
    if (hero.uid === unit.uid) return { ...land, col: seats?.get(unit.uid) ?? reserve ?? unit.col, inReserve: reserve !== null };
    const col = seats?.get(hero.uid);
    return col === undefined ? hero : { ...hero, col };
  });
};

/** A pull spends distance in the air before it moves a grounded unit. */
export const canPull = (heroes: readonly HeroUnit[], unit: HeroUnit) => {
  if (isImmovable(unit)) return false;
  const horizon = combatRowOf(unit);
  if (isAloft(unit))
    return battleDistanceOf(unit) > 1 || unit.row === horizon ||
      seatInRow(heroes, unit, horizon, true) !== null || reserveColumn(heroes, unit, horizon, true) !== null;
  return hasRoomIn(heroes, unit, rowShifted(unit.row, -1));
};

/** True when a push (one row farther) would work on this hero right now. */
export const canPush = (
  heroes: readonly HeroUnit[],
  unit: HeroUnit,
  rows = 1,
  useReserve = true
) =>
  !isImmovable(unit) &&
  activeRows().some((row) => {
    const distance = rowDepth(row) - rowDepth(unit.row);
    const hasRoom = useReserve || isDeep(unit)
      ? hasRoomIn(heroes, unit, row)
      : seatInRow(heroes, unit, row) !== null;
    return distance > 0 && distance <= rows && hasRoom;
  });

/** A brief reason to show when a targeted forced move cannot happen. */
export function forcedMoveBlockReason(
  heroes: readonly HeroUnit[], unit: HeroUnit, kind: 'pull' | 'push', rows: number,
): string | undefined {
  if (forcedDistance(unit, rows) === 0 && !isImmovable(unit)) return 'Heavy ' + heavyOf(unit);
  if (kind === 'pull' ? canPull(heroes, unit) : canPush(heroes, unit, forcedDistance(unit, rows))) return undefined;
  if (isAnchored(unit)) return 'Anchored';
  if (kind === 'pull' && isAloft(unit)) return 'No room to land';
  if (kind === 'pull' && rowDepth(unit.row) === 0) return 'At Frontline';
  if (kind === 'push' && !rowShifted(unit.row, 1)) return 'At Back Edge';
  if (kind === 'push' && isDeep(unit) && !rowShifted(unit.row, 2)) return 'No room behind';
  return 'No room';
}

/**
 * Moves one hero `steps` rows (-1 nearer, 1 farther), sliding that row
 * over to make room. No-op when blocked.
 */
const moveRows = (
  heroes: HeroUnit[],
  uid: number,
  steps: number,
  voluntary = false,
  useReserve = false
) => {
  const unit = heroes.find((hero) => hero.uid === uid);
  // Voluntary repositioning ignores forced-movement immunity.
  if (!unit || (isImmovable(unit) && !voluntary)) return heroes;
  if (isDeep(unit)) return shiftWhole(heroes, uid, steps);
  const row = rowShifted(unit.row, steps);
  const seating = seatInRow(heroes, unit, row);
  // RESERVE: a forced move into a full line takes one of its reserve spots.
  const reserveCol =
    useReserve && !voluntary ? reserveColumn(heroes, unit, row) : null;
  if (!seating && reserveCol !== null && row !== null)
    return heroes.map((hero) =>
      hero.uid === uid
        ? { ...hero, row, col: reserveCol, inReserve: true }
        : hero
    );
  if (!seating || row === null) return heroes;
  // No stepForward here: pushing the last front hero back leaves the
  // front empty until the villain Charges.
  return heroes.map((hero) => {
    const col = seating.get(hero.uid);
    if (col === undefined) return hero;
    return hero.uid === uid
      ? { ...hero, row, col, inReserve: false }
      : { ...hero, col };
  });
};

/**
 * Moves one hero up to `rows` rows, one row at a time, stopping where
 * it is blocked (Pull 2 with one row of room moves it one row).
 * Imperative: each step changes the room left for the next.
 */
const moveRowsUpTo = (
  heroes: HeroUnit[],
  uid: number,
  direction: -1 | 1,
  rows: number
) => {
  let field = heroes;
  for (let step = 0; step < rows; step += 1) {
    const unit = field.find(hero => hero.uid === uid);
    if (direction === -1 && unit && isAloft(unit)) {
      if (!canPull(field, unit)) break;
      const next = unit.statuses.aloft - 1;
      field = battleDistanceOf(unit) === 1
        ? landAloftUnit(field, unit, combatRowOf(unit))
        : field.map(hero => hero.uid !== uid ? hero : unit.unifiedAloft ? shiftUnifiedAloft(hero, 1) : {
          ...hero, statuses: { ...hero.statuses, aloft: next },
        });
      continue;
    }
    const moved = moveRows(field, uid, direction, false, true);
    if (moved === field) break;
    field = moved;
  }
  return field;
};

/* DASH: the acting hero advances without moving the rest of the field. */
export function advanceHeroBy(heroes: readonly HeroUnit[], unit: HeroUnit, rows: number): HeroUnit[] {
  let field = [...heroes];
  if (isAnchored(unit) || isPinned(unit) || isAloft(unit)) return field;
  for (let step = 0; step < rows; step += 1) field = moveRows(field, unit.uid, -1, true);
  return field;
}

/** A Rogue can withdraw one line without moving the villain or breaking Pin. */
export function retreatHeroToMidline(heroes: HeroUnit[], uid: number): HeroUnit[] {
  const rogue = heroes.find(unit => unit.uid === uid);
  if (!rogue || rogue.row !== 'front' || isAnchored(rogue) || isPinned(rogue) || isAloft(rogue)) return heroes;
  return moveRows(heroes, uid, 1, true);
}

/** Pull N: the hero steps up to `rows` rows nearer (stops if blocked). */
export const pullHero = (heroes: HeroUnit[], uid: number, rows = 1, alreadyReduced = false) => {
  const unit = heroes.find(hero => hero.uid === uid);
  return unit ? moveRowsUpTo(heroes, uid, -1, alreadyReduced ? rows : forcedDistance(unit, rows)) : heroes;
};

/** Pull the nearest enemies first, freeing space for the ones behind them. */
export function pullHeroes(heroes: HeroUnit[], targets: ReadonlySet<number>, rows: number): HeroUnit[] {
  const ordered = heroes.filter(unit => targets.has(unit.uid))
    .sort((a, b) => (rowDepth(combatRowOf(a)) + a.statuses.aloft) - (rowDepth(combatRowOf(b)) + b.statuses.aloft));
  return ordered.reduce((field, unit) => pullHero(field, unit.uid, rows), heroes);
}

/** Push straight back, sliding occupants aside. Skip a full row if there is room farther within range. */
export const pushHero = (
  heroes: HeroUnit[],
  uid: number,
  rows = 1,
  useReserve = true,
  voluntarySetup = false,
) => {
  const unit = heroes.find(hero => hero.uid === uid);
  if (!unit) return heroes;
  let field = heroes;
  let remaining = Math.min(voluntarySetup ? rows : forcedDistance(unit, rows), lastRowDepth());
  for (let distance = 1; distance <= remaining; distance++) {
    const moved = moveRows(field, uid, distance, false, useReserve);
    if (moved === field) continue;
    field = moved;
    remaining -= distance;
    distance = 0;
  }
  return field;
};

/** After acting, each hero tries one step toward its preferred row. */
export const advanceHeroes = (heroes: HeroUnit[], hold?: ReadonlySet<number>): HeroUnit[] => {
  let field = heroes;
  for (const unit of heroes) {
    if (hold?.has(unit.uid) || isAnchored(unit) || isPinned(unit) || isAloft(unit) || getHero(unit.heroId).trainingOnly) continue;
    const direction = -Math.sign(rowsBehindHome(unit));
    if (!direction) continue;
    field = isDeep(unit)
      ? shiftWhole(field, unit.uid, direction)
      : moveRows(field, unit.uid, direction, true);
  }
  return field;
};

/**
 * Back Step: every hero falls back `rows` rows where there is room
 * behind it. Heroes on the last row stay, and so does anyone whose
 * row behind is full, and so do Anchored heroes (see fieldMovers).
 * The farthest heroes move first, so they make
 * room for the ones in front of them. Imperative: each step changes
 * the room left for the next.
 */
export const fallBack = (
  heroes: readonly HeroUnit[],
  rows: number,
  knockbackTargets?: ReadonlySet<number>,
  voluntary = false,
  /** The villain was knocked back: Walls, Gates and Blockages stay put in the world, so they fall back too. */
  obstaclesMove = false,
  /** During a player Backstep, pinned foes stay put in world space and get farther away. */
  includePinned = false,
): HeroUnit[] => {
  let field = [...heroes];
  if (knockbackTargets) {
    const targets = field
      .filter((unit) => knockbackTargets.has(unit.uid))
      .sort((a, b) => rowDepth(b.row) - rowDepth(a.row));
    for (const unit of targets) field = pushHero(field, unit.uid, rows);
    return field;
  }
  for (let step = 0; step < rows; step += 1) {
    // Anchored heroes hold their line; the rest slide around them.
    const movers = new Set(fieldMovers(field, obstaclesMove, includePinned).map((unit) => unit.uid));
    const farthestFirst = field
      .filter((unit) => movers.has(unit.uid))
      .sort((a, b) => rowDepth(b.row) - rowDepth(a.row));
    for (const unit of farthestFirst) {
      field = isImmovable(unit) || isDeep(unit) || isObstacle(unit)
        ? shiftWhole(field, unit.uid, 1)
        // Backstep changes the player's distance; it isn't a Knockback on the enemy.
        : pushHero(field, unit.uid, 1, false, voluntary);
    }
  }
  return field;
};

// --- TARGETING ---

/** True for effects that are aimed at one chosen hero. */
const isSingleTarget = (effect: CardDef['effects'][number]): boolean =>
  (effect.kind === 'reap' && effect.target !== 'all') || effect.kind === 'consumeHex' || effect.kind === 'killLowerHp' || (effect.kind === 'shuffle' && effect.target !== 'all') ||
  (effect.kind === 'random' && (effect.baseDamage ?? 0) > 0) ||
  (effect.kind === 'pull' && effect.target !== 'all') ||
  (effect.kind === 'push' && effect.target !== 'all') ||
  (effect.kind === 'displacement' && effect.target === 'one') ||
  ((effect.kind === 'damage' ||
    effect.kind === 'hex' ||
    effect.kind === 'randomCurses' ||
    effect.kind === 'poison' ||
    effect.kind === 'burn' ||
    effect.kind === 'frost' ||
    effect.kind === 'shock' ||
    effect.kind === 'weaken' ||
    effect.kind === 'dispel' ||
    effect.kind === 'disrupt') &&
    effect.target === 'one' && !(effect.kind === 'burn' && effect.self));

export const cardTargetRestriction = (card: Pick<CardDef, 'frontlineOnly' | 'backlineOnly' | 'targetsAloft'>) =>
  card.frontlineOnly ? 'frontline' : card.targetsAloft ? (card.backlineOnly ? 'backlineOrAloft' : 'aloft') : card.backlineOnly ? 'backline' : undefined;

/** Works out which heroes a card may be aimed at (see TargetRule). */
export const targetRuleOf = (cardId: CardId, card = getCard(cardId)): TargetRule => {
  const { effects, reach, type } = card;
  if (card.laneSplitPull) return 'any';
  if (effects.some(effect => effect.kind === 'repair')) return 'any';
  const restriction = cardTargetRestriction(card);
  if (restriction) return effects.some(isSingleTarget) ? restriction : 'none';
  // A leading Pull can bring a rear target into Melee range before the strike.
  if (type === 'melee' && effects[0]?.kind === 'pull' && effects[0].target !== 'all') return 'meleePull';
  // A front-row Melee target still takes the strike when Knockback is blocked.
  if (type === 'melee' && !reach && effects.some(isSingleTarget))
    return 'front';
  // A ranged strike still has a legal target when its bonus Knockback cannot move it.
  if (type === 'range' && effects.some(effect => effect.kind === 'damage' && effect.target === 'one') &&
      effects.some(effect => effect.kind === 'push' && effect.target !== 'all')) return 'any';
  if (effects.some(effect => effect.kind === 'pull' && effect.target !== 'all')) return 'pullable';
  if (
    effects.some((effect) => effect.kind === 'push' && effect.target !== 'all')
  )
    return 'pushable';
  if (!effects.some(isSingleTarget)) return 'none';
  return 'any';
};

// --- WHO A CARD AFFECTS ---
/**
 * Effect kinds that land on the villain (the player) or its cards, not
 * a hero. Imbue acts on a card in hand.
 */
const SELF_EFFECT_KINDS: ReadonlySet<CardDef['effects'][number]['kind']> =
  new Set([
    'guard',
    'cloak',
    'wrath',
    'buff',
    'draw',
    'energy',
    'strained',
    'fatigue',
    'heal',
    'cleanse',
    'removePoison',
    'turnAccuracy',
    'protect',
    'brace',
    'move',
    'rush',
    'charge',
    'backStep',
    'momentum',
    'armor',
    'imbue',
  ]);

/** True when an effect lands on the villain rather than a hero. */
export const isSelfEffect = (effect: CardDef['effects'][number]): boolean =>
  SELF_EFFECT_KINDS.has(effect.kind) || (effect.kind === 'burn' && effect.self === true);

/** True when a card does something to the villain (guard, draw ...). */
export const affectsSelf = (cardId: CardId): boolean =>
  Boolean(getCard(cardId).lastingAfflictionDamagePercent) || getCard(cardId).effects.some(isSelfEffect);

/** True when a card does something to one or more heroes. */
export const affectsHeroes = (cardId: CardId): boolean =>
  getCard(cardId).effects.some((effect) => effect.kind !== 'place' && effect.kind !== 'repair' && !isSelfEffect(effect));

/**
 * The heroes that fit a target rule, in battlefield order, for a card
 * of `type`. A hero Aloft fits only cards that can reach it (canReach).
 */
export const legalTargets = (
  heroes: readonly HeroUnit[],
  rule: TargetRule,
  type: CardType,
  pushRows = 1,
  meleeDepth = 0,
  pullRows = 1
): HeroUnit[] => {
  const shelterBlocks = SHELTER_BLOCKS.has(type);
  const reachable = heroes.filter((unit) => !isCloaked(unit) && canReach(unit, type) &&
    !(shelterBlocks && isSheltered(heroes, unit, type)));
  switch (rule) {
    case 'none':
    case 'any':
      return reachable;
    case 'aloft':
    case 'backlineOrAloft':
      return heroes.filter(unit => unit.hp > 0 && !unit.inReserve && !isCloaked(unit) &&
        (isAloft(unit) || (rule === 'backlineOrAloft' && unit.row === 'horizon' && canReach(unit, type))));
    case 'backline':
      return reachable.filter(unit => unit.hp > 0 && !unit.inReserve && unit.row === 'horizon');
    case 'frontline':
      return reachable.filter(unit => unit.hp > 0 && !unit.inReserve && !isAloft(unit) && rowDepth(combatRowOf(unit)) === 0);
    case 'front':
      // LUNGE (skill tree) lets Melee reach meleeDepth rows past the front.
      return reachable.filter((unit) => rowDepth(unit.row) <= meleeDepth);
    case 'meleePull':
      return heroes.filter(unit => {
        if (isCloaked(unit) || unit.taxiarchStar) return false;
        if (isAloft(unit)) return canPull(heroes, unit);
        if (rowDepth(unit.row) <= meleeDepth) return true;
        const pulled = pullHero([...heroes], unit.uid, pullRows).find(other => other.uid === unit.uid);
        return pulled !== undefined && rowDepth(pulled.row) <= meleeDepth;
      });
    case 'pullable':
      // A grounded enemy already at the Frontline stays a legal target (Sam): the
      // Pull just doesn't move it, and the card's other effects still land.
      return heroes.filter(unit => !isCloaked(unit) && !unit.taxiarchStar &&
        ((!isAloft(unit) && rowDepth(combatRowOf(unit)) === 0) ||
          (isImmovable(unit) && rowDepth(combatRowOf(unit)) > 0) || canPull(heroes, unit)));

    case 'pushable':
      return reachable.filter(
        (unit) =>
          (isImmovable(unit) && rowDepth(unit.row) < lastRowDepth()) ||
          canPush(heroes, unit, pushRows)
      );
  }
};

/**
 * Heroes an area effect of a `type` card hits: melee sweeps the front
 * row, Reach all. A hero Aloft is hit only by types that reach it
 * (canReach; a Range or Magic hit then rolls its evasion).
 */
export const areaTargets = (
  heroes: readonly HeroUnit[],
  isMelee: boolean,
  type: CardType,
  meleeDepth = 0
): HeroUnit[] =>
  heroes.filter(
    (unit) =>
      canReach(unit, type) && (!isMelee || rowDepth(unit.row) <= meleeDepth)
  );

/** All Randomly ignores lane depth, but respects normal target immunity. */
export const allRandomTargets = (heroes: readonly HeroUnit[], type: CardType): HeroUnit[] =>
  heroes.filter(unit => unit.hp > 0 && !unit.inReserve && !isCloaked(unit) && canReach(unit, type));

/**
 * Every hero an area card would hit: hex and weaken to ALL reach every
 * hero, damage to ALL reaches the front row only unless the card has
 * Reach (mirrors resolveTargets in combat.ts).
 */
export const cardAreaTargets = (
  heroes: readonly HeroUnit[],
  cardId: CardId,
  meleeDepth = 0
): HeroUnit[] => {
  const card = getCard(cardId);
  const { effects, reach, type } = card;
  const restriction = cardTargetRestriction(card);
  if (effects.some(effect => effect.kind === 'damage' && effect.allRandomly)) return allRandomTargets(heroes, type);
  if (restriction && effects.some(effect => effect.kind === 'damage' && effect.target !== 'one'))
    return legalTargets(heroes, restriction, type);
  const areaEffects = effects.filter(
    (effect) => 'target' in effect && effect.target === 'all'
  );
  const hitsEveryone = areaEffects.some(
    (effect) => (effect.kind !== 'damage' && effect.kind !== 'push') || reach
  );
  if (areaEffects.length === 0) return [];
  const affected = new Set(areaTargets(heroes, !hitsEveryone, type, meleeDepth).map(unit => unit.uid));
  const pullAll = areaEffects.some(effect => effect.kind === 'pull');
  return heroes.filter(unit => affected.has(unit.uid) || (pullAll && isAloft(unit) && canPull(heroes, unit)));
};
