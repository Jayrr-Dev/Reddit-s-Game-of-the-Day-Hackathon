// ===================================================================
// ENERGY DETAILS (PURE)
// Everything the energy tray's tooltip shows: the Energy you have now,
// what each turn refills, the cap, the Reserve slots, and where each
// number comes from. Read through combatantBonuses, the same stats the
// turn refill uses (startPlayerTurn), so the tooltip can't drift from combat.
// ===================================================================

import { characterBonuses, buildStats } from './character.ts';
import { combatantBonuses } from './combatant.ts';
import { pandoraTrade } from './pandora.ts';
import type { CombatState } from './types.ts';

// --- TYPES ---
/** The energy stats the tooltip breaks down. */
export type EnergyStatKey = 'startingEnergy' | 'maxEnergy' | 'retainEnergy';

/**
 * One energy stat split by source. `base` is every villain's start,
 * `build` what traits and gear add, `run` what Borrowed Powers and
 * Legendary gift tolls add (negative for a toll). `total` is the value
 * combat uses, after its floors, so the parts may not sum to it exactly.
 */
export type EnergyStatSplit = { total: number; base: number; build: number; run: number };

export type EnergyDetails = {
  energy: number;
  /** Energy stored in Reserve between turns. */
  reserve: number;
  perTurn: EnergyStatSplit;
  max: EnergyStatSplit;
  reserveSlots: EnergyStatSplit;
  /** Mana Well: Energy banked for next turn if this one ends at 0, past the cap. */
  manaWell: number;
  /** Strained: Energy lost from the next refill. */
  strained: number;
  /** A curse or boss item stops Energy carrying over this turn. */
  isCarryBlocked: boolean;
};

// --- HELPERS ---
/** Splits one stat into its base, build and run parts. */
const splitStat = (total: number, base: number, built: number, run: number): EnergyStatSplit =>
  ({ total, base, build: built - base, run });

// --- MAIN ---
/** Reads the villain's energy numbers and their sources from a fight. */
export const energyDetails = (combat: CombatState): EnergyDetails => {
  const { player } = combat;
  const totals = combatantBonuses(player);
  const built = buildStats(player);
  // Legacy saves started with a 10 cap, so that stays "base", not a build bonus.
  const base = characterBonuses({}, undefined, undefined, false, false, !!player.legacyEnergyAccuracy);
  const split = (key: EnergyStatKey) => splitStat(totals[key], base[key], built[key], player.borrowedStats?.[key] ?? 0);
  return {
    energy: combat.energy,
    reserve: combat.reserve,
    perTurn: split('startingEnergy'),
    max: split('maxEnergy'),
    reserveSlots: split('retainEnergy'),
    manaWell: player.statuses.manaWell ?? 0,
    strained: player.statuses.strained ?? 0,
    isCarryBlocked: !!pandoraTrade(combat.pandoraEffect).noReserve || combat.equipmentCounters?.bossNoReserveTurn === combat.turn,
  };
};
