// ===================================================================
// JEWELRY COPIES
// A player may own several copies of a Common, Uncommon or Rare piece,
// but only one of each Epic or Legendary piece. The first copy keeps the
// piece's own id; later copies add a number, as in `vr-r001#2`, so each
// copy is its own physical item that can be worn, traded or saved.
// ===================================================================

import { baseEquipmentId, COPY_MARK, EQUIPMENT_CATALOG, type ProductionEquipmentId } from './equipmentCatalog.ts';

// --- TYPES ---
/** A second or later copy of a production piece. */
export type JewelryCopyId = `${ProductionEquipmentId}${typeof COPY_MARK}${number}`;

// --- RULES ---
const STACKABLE_RARITIES: ReadonlySet<string> = new Set(['Common', 'Uncommon', 'Rare']);
const COPY_PATTERN = /^(.+)#([2-9]|[1-9]\d+)$/;

/** True when a piece's rarity allows more than one copy. */
export const canHoldCopies = (id: string): boolean => {
  const base = baseEquipmentId(id);
  const item = EQUIPMENT_CATALOG.find(entry => entry.id === base);
  return !!item && STACKABLE_RARITIES.has(item.rarity);
};

/** A well-formed copy id (copy 2 or later) of a piece that allows copies. */
export const isJewelryCopyId = (id: unknown): id is JewelryCopyId => {
  if (typeof id !== 'string') return false;
  const match = COPY_PATTERN.exec(id);
  return !!match && canHoldCopies(match[1]!) && match[1] === baseEquipmentId(id);
};

/** The copy number of a jewelry id: 1 for the original piece. */
export const copyNumber = (id: string): number => {
  const match = COPY_PATTERN.exec(id);
  return match ? Number(match[2]) : 1;
};

/**
 * The id a newly gained piece should be saved under: the piece itself when it
 * is not owned yet, the next free copy when copies are allowed, or undefined
 * when the player already owns the only copy they may hold.
 */
export function nextJewelryId<T extends string>(owned: Partial<Record<string, number>>, id: T): T | JewelryCopyId | undefined {
  if (owned[id] === undefined) return id;
  if (!canHoldCopies(id)) return undefined;
  for (let copy = 2; ; copy++) {
    const candidate = `${id}${COPY_MARK}${copy}` as JewelryCopyId;
    if (owned[candidate] === undefined) return candidate;
  }
}
