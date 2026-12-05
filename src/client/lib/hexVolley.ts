// ===================================================================
// HEX VOLLEY
// When a Lasting (or sealed) Hex card goes off on its own, between
// your plays, its banshees fly in from off screen to every unit it cursed,
// one wave per impact frame, so the trigger is obvious (Sam, 2026-12-05).
// ===================================================================

import { getCard, type CardId } from '../../shared/game/cards';
import type { CombatState } from '../../shared/game/types';

// --- HELPERS ---
/** True for a card that lays Hex. */
export const laysHex = (cardId: CardId | undefined): boolean =>
  !!cardId && getCard(cardId).effects.some((effect) => effect.kind === 'hex');

/** Units the step from `before` to `after` cursed: more Hex, or a Hex burst. */
const hexedBetween = (before: CombatState, after: CombatState): number[] =>
  after.heroes.filter((unit) => {
    const old = before.heroes.find((hero) => hero.uid === unit.uid);
    return !!old && (unit.statuses.hex > old.statuses.hex || (unit.hexDamageTaken ?? 0) > (old.hexDamageTaken ?? 0));
  }).map((unit) => unit.uid);

/** The units each impact frame cursed, in order (each frame against the one before it). */
export const hexVolleyWaves = (before: CombatState, impacts: readonly CombatState[]): number[][] =>
  impacts.map((impact, index) => hexedBetween(impacts[index - 1] ?? before, impact));

/** How far past the screen's edge a banshee starts (px), so it flies in from out of view. */
const OFFSCREEN_MARGIN = 60;

/** A random point just outside one of the screen's four edges. */
export const offscreenPoint = (random: () => number = Math.random): { x: number; y: number } => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const along = random();
  switch (Math.floor(random() * 4)) {
    case 0: return { x: along * width, y: -OFFSCREEN_MARGIN };
    case 1: return { x: width + OFFSCREEN_MARGIN, y: along * height };
    case 2: return { x: along * width, y: height + OFFSCREEN_MARGIN };
    default: return { x: -OFFSCREEN_MARGIN, y: along * height };
  }
};
