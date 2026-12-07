// --- SIN SHOP PLAQUES ---
import type { SinCurioScene } from '../../shared/game/sinCurios';

/** What each Sin's name plate says: the shelf it stocks and one line in its own voice. */
export interface SinShopPlaque {
  /** Plain description of the stock, so players know what the shop sells before scanning it. */
  wares: string;
  /** A short quote taken from the Sin's canon lines (sinQuests.ts, sinShopDialogue.ts). */
  motto: string;
}

// --- PLAQUE COPY PER SIN ---
// Wares follow the stock rules in sinCurios.ts (gearFor/cardFor); mottos reuse existing canon lines.
export const SIN_SHOP_PLAQUES = {
  greed: { wares: 'Amulets and Utility cards', motto: 'Let it pile up. I want to hear it fall.' },
  sloth: { wares: 'Guard gear and defensive cards', motto: 'Stay put. Let them tire first.' },
  envy: { wares: 'Poison and mixed goods', motto: 'You cannot undo a taste.' },
  lust: { wares: 'Bleed, Magic and status amulets', motto: 'One thread will do. Pull, and watch the others follow.' },
  pride: { wares: 'Weapon gear, Melee and Range cards', motto: 'Anyone can take a city and call himself a king.' },
  gluttony: { wares: 'Amulets and Hex cards', motto: 'I refuse to eat plain.' },
} as const satisfies Readonly<Record<Exclude<SinCurioScene, 'wrath'>, SinShopPlaque>>;
