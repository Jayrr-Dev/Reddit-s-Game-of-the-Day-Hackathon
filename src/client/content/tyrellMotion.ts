import { drawColumnOf, isPinned, isCellOpen, sizeOf } from '../../shared/game/battlefield.ts';
import { BATTLEFIELD_COLUMNS } from '../../shared/game/rules.ts';
import type { HeroUnit } from '../../shared/game/types.ts';
import { TYRELL_LEGACY_RIGHT_SWING, TYRELL_MOVES } from '../../shared/game/tyrell.ts';

export const TYRELL_ATLAS_COLUMNS = 3;
/** Visual-only scale; used by the art and its unscaled HUD together. */
export const TYRELL_LEGACY_DISPLAY_SCALE = 1.25;
const IDLE_TILE_PIXELS = 768;
// Measured from the approved, bottom-aligned idle WebP.
export const TYRELL_IDLE_HEAD_Y = 77 / IDLE_TILE_PIXELS;
export const TYRELL_IDLE_SOLE_Y = 725 / IDLE_TILE_PIXELS;
type TyrellMove = (typeof TYRELL_MOVES)[keyof typeof TYRELL_MOVES];
type TyrellClip = Readonly<{
  file: string;
  holds: readonly number[];
  contacts: readonly number[];
  travelAt?: number;
}>;

/** Each impact is synchronized to the beginning of its authored contact cel. */
const CLIPS = {
  [TYRELL_MOVES.leftSwing]: { file: 'left-swing', holds: [60, 140, 60, 90, 230], contacts: [200] },
  [TYRELL_MOVES.riposte]: { file: 'right-swing', holds: [60, 140, 60, 90, 230], contacts: [200] },
  [TYRELL_MOVES.jumpAttack]: { file: 'jump-attack', holds: [60, 170, 160, 90, 300], contacts: [480], travelAt: 230 },
  [TYRELL_MOVES.block]: { file: 'block', holds: [75, 135, 90, 100, 200], contacts: [210] },
  [TYRELL_MOVES.doubleSwing]: { file: 'double-swing', holds: [85, 120, 110, 135, 350], contacts: [205, 450] },
  [TYRELL_MOVES.guardbreakerRush]: { file: 'charging-attack', holds: [60, 85, 95, 55, 185], contacts: [295], travelAt: 60 },
  [TYRELL_MOVES.chargingAttack]: { file: 'charging-attack', holds: [60, 110, 135, 75, 220], contacts: [380], travelAt: 60 },
} as const satisfies Readonly<Record<Exclude<TyrellMove, typeof TYRELL_MOVES.measuredRetreat>, TyrellClip>>;

export function tyrellClipOf(move?: string): TyrellClip | undefined {
  if (move === TYRELL_LEGACY_RIGHT_SWING) return CLIPS[TYRELL_MOVES.riposte];
  return move && Object.hasOwn(CLIPS, move) ? CLIPS[move as keyof typeof CLIPS] : undefined;
}

export const tyrellClipMs = (clip: TyrellClip): number => clip.holds.reduce((sum, ms) => sum + ms, 0);

// --- PARRY ---
const PARRY_CEL_HOLDS_MS = [65, 80, 75] as const;
export const TYRELL_PARRY_MS = PARRY_CEL_HOLDS_MS.reduce<number>((sum, ms) => sum + ms, 0);
export type TyrellParryClip = 'parry-high' | 'parry-low';

/** Only new confirmed counters get a reaction; each blocked blow advances the alternation. */
export function tyrellParryClips(previous: number, current: number): TyrellParryClip[] {
  return Array.from({ length: Math.max(0, current - previous) }, (_, index) =>
    (previous + index) % 2 === 0 ? 'parry-high' : 'parry-low');
}

/** Start at contact, then hold each deflection/recovery cel without blending atlas tiles. */
export function tyrellParryKeyframes(sources: readonly string[]): Keyframe[] {
  const total = sources.length * TYRELL_PARRY_MS;
  let elapsed = 0;
  return [
    ...sources.flatMap(src => PARRY_CEL_HOLDS_MS.map((hold, cel) => {
      const offset = elapsed / total;
      elapsed += hold;
      return { offset, opacity: 1, backgroundImage: 'url("' + src + '")',
        backgroundPosition: tyrellFramePosition(cel, 1), easing: 'steps(1, end)' };
    })),
    { offset: 1, opacity: 0 },
  ];
}

export type TyrellFootworkSide = -1 | 1;

/** Pick the nearest visible open flank. The tie roll is cosmetic, not combat RNG. */
export function tyrellFootworkSide(unit: HeroUnit, field: readonly HeroUnit[], tieRoll: number): TyrellFootworkSide | undefined {
  if (isPinned(unit)) return;
  const visible = field.filter(other => other.hp > 0 && !other.inReserve);
  const others = visible.filter(other => other.uid !== unit.uid);
  const origin = drawColumnOf(unit, visible);
  const open = (side: TyrellFootworkSide) => {
    const col = origin + side;
    return col >= 0 && col + sizeOf(unit) <= BATTLEFIELD_COLUMNS &&
      Array.from({ length: sizeOf(unit) }, (_, index) => col + index)
        .every(candidate => isCellOpen(others, { row: unit.row, col: candidate }));
  };
  const left = open(-1), right = open(1);
  return left && right ? (tieRoll < .5 ? -1 : 1) : left ? -1 : right ? 1 : undefined;
}

/** Offset the authored cels toward a flank at contact, then settle onto the current lane anchor. */
export function tyrellFootworkKeyframes(clip: TyrellClip, side: TyrellFootworkSide, slotPercent: number): Keyframe[] {
  const total = tyrellClipMs(clip);
  const first = clip.contacts[0]!;
  const last = clip.contacts.at(-1)!;
  const flank = 'cubic-bezier(.45, 0, .3, 1)';
  const settle = 'cubic-bezier(.4, 0, .2, 1)';
  const step = (side * slotPercent) + '% 0';
  return [
    { offset: 0, translate: '0% 0', easing: flank },
    { offset: first / total, translate: step, easing: last === first ? settle : 'linear' },
    ...(last > first ? [{ offset: last / total, translate: step, easing: settle }] : []),
    { offset: 1, translate: '0% 0' },
  ];
}

export function tyrellFramePosition(frame: number, rows: number): string {
  const x = frame % TYRELL_ATLAS_COLUMNS * 50;
  const y = rows > 1 ? Math.floor(frame / TYRELL_ATLAS_COLUMNS) * 100 / (rows - 1) : 0;
  return `${x}% ${y}%`;
}
