// --- SIN SHOP PLAQUES ---
import type { SinCurioScene } from '../../shared/game/sinCurios';

/** What each Sin's name plate says under its name. */
export interface SinShopPlaque {
  /** Plain description of the stock, so players know what the shop sells before scanning it. */
  wares: string;
}

// --- PLAQUE COPY PER SIN ---
// Wares follow the stock rules in sinCurios.ts (gearFor/cardFor).
export const SIN_SHOP_PLAQUES = {
  greed: { wares: 'Amulets and Utility cards' },
  sloth: { wares: 'Guard gear and defensive cards' },
  envy: { wares: 'Poison and mixed goods' },
  lust: { wares: 'Bleed, Magic and status amulets' },
  pride: { wares: 'Weapon gear, Melee and Range cards' },
  gluttony: { wares: 'Amulets and Hex cards' },
} as const satisfies Readonly<Record<Exclude<SinCurioScene, 'wrath'>, SinShopPlaque>>;
