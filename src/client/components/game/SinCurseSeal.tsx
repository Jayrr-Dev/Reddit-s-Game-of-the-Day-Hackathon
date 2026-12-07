import type { HellArtifactId } from '../../../shared/game/hellArtifacts';
import type { HellCurseId } from '../../../shared/game/hellArtifactRelics';
import { hellGiftArt } from './HellGiftSeal';
import { InkCurseSeal } from './menu/InkCurseSeal';
import './sinCurseSeal.css';

/** Keep the established host palettes while giving every curse its own ink stamp. */
const SIN_CURSE_INK = {
  'pride-champion': [40, 0],
  'pride-ivory-arrogance': [48, 4],
  'greed-credit': [28, 1],
  'greed-borrowed-fortune': [34, 5],
  'lust-pulse': [349, 2],
  'lust-crimson-fixation': [323, 6],
  'lust-crimson-fixation-bleed': [358, 8],
  'envy-jealousy': [118, 3],
  'envy-pilfered-sight': [91, 7],
  'gluttony-appetite': [287, 9],
  'gluttony-hollow-feast': [274, 11],
  'sloth-stillness': [209, 10],
  'sloth-stone-sleep': [194, 12],
} as const satisfies Record<HellCurseId, readonly [hue: number, variation: number]>;

// These later variants used a generic fallback engraving in HellGiftSeal.
const VARIANT_STAMPS: Partial<Record<HellCurseId, string>> = {
  'pride-ivory-arrogance': 'M4 5l8-2 8 2v8l-8 8-8-8zM7 9l4 2-1 3-3-2zM17 9l-4 2 1 3 3-2z',
  'greed-borrowed-fortune': 'M4 21h16M6 21V10a6 6 0 0 1 12 0v11M12 8l3 4-3 4-3-4z',
  'lust-crimson-fixation': 'M12 12v9m0-4 5-3M12 13C2 15 2 6 6 5l4 2 2-4 3 4 4-1c4 5-1 10-7 7z',
  'lust-crimson-fixation-bleed': 'M9 3h6l1 3-2 2 4 7a4 4 0 0 1-4 6h-4a4 4 0 0 1-4-6l4-7-2-2zM11 11c-2 4-3 6 0 7m7-6h2m-2 5 3 1',
  'envy-pilfered-sight': 'M2 12q10-12 20 0-10 12-20 0zM12 8l2 4-2 4-2-4zM5 5l2 2m10 0 2-2',
  'gluttony-hollow-feast': 'M3 7h18q-1 8-6 9v3h3v2H6v-2h3v-3q-5-1-6-9zM7 10l2 3 3-3 3 3 2-3',
  'sloth-stone-sleep': 'M5 3h14m-14 18h14M7 3v4l5 5-5 5v4m10-18v4l-5 5 5 5v4m-8-2 3-3 3 3z',
};

export function SinCurseSeal({ gift }: { gift: HellArtifactId }) {
  if (!Object.hasOwn(SIN_CURSE_INK, gift)) return null;
  const [hue, variation] = SIN_CURSE_INK[gift as HellCurseId];
  const [, outline, engraving] = hellGiftArt(gift);
  return <InkCurseSeal stamp={VARIANT_STAMPS[gift as HellCurseId] ?? (outline + ' ' + engraving)} hue={hue} variation={variation} className="sin-curse-seal"/>;
}
