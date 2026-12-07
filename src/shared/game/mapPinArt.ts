import type { AreaMapNode } from './areaMap.ts';

// --- STOP LANDMARK RULES ---
/** Which kind of map scene a pin is drawn on. */
export type PinScene = 'atlas' | 'city' | 'village';

/** What decides whether a map pin draws a landmark sprite (Curio statue, shop, camp, lodge...). */
export interface StopLandmarkInput {
  nodeKind: AreaMapNode['kind'];
  scene: PinScene;
  /** The pin already has a seeded Curio design. */
  hasCurioDesign: boolean;
  /** City pins that use the service-building art (inn, smithy, shop...). */
  usesServiceArt: boolean;
}

/**
 * Every Curio always carries a landmark sprite: Curio pins have no other icon since the "?" mark was dropped
 * (Sam, 2026-12-07), so a Curio without one would show only its label. Other stops keep their scene rules.
 */
export function showsStopLandmark({ nodeKind, scene, hasCurioDesign, usesServiceArt }: StopLandmarkInput): boolean {
  if (nodeKind === 'curio' || hasCurioDesign) return true;
  if (scene === 'atlas') return nodeKind === 'building';
  return scene === 'city' && usesServiceArt;
}
