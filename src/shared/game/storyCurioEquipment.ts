import { equipmentItem, CRUCIBLE_MITT, BELL_OF_THE_UNBOUND, FERRYMAN_DUE, SUNCLAY_RING, UNNAMED_RING } from './equipmentCatalog.ts';
import { nextJewelryId } from './jewelryCopies.ts';
import { stopSeed } from './kingdom.ts';
import { pickDistinct } from './rng.ts';
import type { RunState } from './run.ts';
import { curioBagCanFitNewStack } from './storyCurioWorldItems.ts';

// The live general equipment pool's eligible Rare rings at v52. A future
// catalogue change must not reshuffle offers in an already-issued Story run.
const RARE_RINGS_V52 = [
  'vr-r030', 'vr-r033', 'vr-r037', 'vr-r038', 'vr-r039', 'vr-r040',
  'vr-r041', 'vr-r042', 'vr-r043', 'vr-r044', 'vr-r045', 'vr-r048',
  'vr-r049', 'vr-r051', 'vr-r056', 'vr-r058', 'vr-r063', 'vr-r065',
] as const;

export type CurioEquipmentOfferIndex = 0 | 1 | 2;
const PELLA_EPIC_RINGS_V52 = ['vr-r057', 'vr-r059', 'vr-r060', 'vr-r061', 'vr-r064', 'vr-r067', 'vr-r068', 'vr-r069'] as const;
const PELLA_LEGENDARY_RINGS_V52 = ['vr-r066'] as const;

/** Fixed v52 universe; tier unlocks are for this receipt only. */
export function storyCurioPellaRingOffers(run: RunState, eventId: string) {
  if (run.pellaReceipt !== 'held' || !curioBagCanFitNewStack(run)) return [];
  const level = run.character.level;
  const held = new Set(run.character.inventory.map(item => equipmentItem(item.id)?.id));
  const pool = [...RARE_RINGS_V52, ...(level >= 15 ? PELLA_EPIC_RINGS_V52 : []),
    ...(level >= 30 ? PELLA_LEGENDARY_RINGS_V52 : [])].filter(id => !held.has(id));
  if (pool.length < 3) return [];
  return pickDistinct(stopSeed(run.dailyKey, 'story-curio-pella-rings-v52:' + run.attempt + ':' + eventId, run.stop), pool, 3)[0];
}

export function selectedCurioPellaRing(run: RunState, eventId: string, index: CurioEquipmentOfferIndex) {
  const definition = equipmentItem(storyCurioPellaRingOffers(run, eventId)[index]);
  if (!definition || definition.slot !== 'ring' || !['Rare', 'Epic', 'Legendary'].includes(definition.rarity)) return;
  return { id: definition.id, name: definition.name, slot: definition.slot };
}
const LEGENDARY_EQUIPMENT_V52 = ['vr-r066', 'vr-a028', 'vr-a029', 'vr-a032', 'vr-a033'] as const;

export function storyCurioLegendaryEquipmentOffers(run: RunState, eventId: string) {
  if (!curioBagCanFitNewStack(run)) return [];
  const held = new Set(run.character.inventory.map(item => equipmentItem(item.id)?.id));
  return pickDistinct(
    stopSeed(run.dailyKey, 'story-curio-legendary-equipment-v52:' + run.attempt + ':' + eventId, run.stop),
    LEGENDARY_EQUIPMENT_V52.filter(id => !held.has(id)), 2,
  )[0];
}
/** Single seeded payment receipt; no offer list, player index, or duplicate base item. */
export function randomStoryCurioLegendaryEquipment(run: RunState, eventId: string) {
  if (!curioBagCanFitNewStack(run)) return;
  const held = new Set(run.character.inventory.map(item => equipmentItem(item.id)?.id));
  const [picked] = pickDistinct(stopSeed(run.dailyKey, 'story-curio-single-legendary-v52:' + run.attempt + ':' + eventId, run.stop),
    LEGENDARY_EQUIPMENT_V52.filter(id => !held.has(id)), 1)[0];
  const item = picked && equipmentItem(picked);
  if (item) return { id: item.id, name: item.name, slot: item.slot };
}

export type FixedCurioEquipment = typeof BELL_OF_THE_UNBOUND | typeof SUNCLAY_RING | typeof FERRYMAN_DUE | typeof UNNAMED_RING | typeof CRUCIBLE_MITT;

/** A named one-off reward cannot clone existing equipment or overfill the run bag. */
export function fixedCurioEquipment(run: RunState, id: FixedCurioEquipment) {
  if (!curioBagCanFitNewStack(run) ||
      run.character.inventory.some(item => equipmentItem(item.id)?.id === id)) return;
  const definition = equipmentItem(id);
  if (definition) return { id: definition.id, name: definition.name, slot: definition.slot };
}

export function storyCurioRareRingOffers(run: RunState, eventId: string) {
  if (!curioBagCanFitNewStack(run)) return [];
  return pickDistinct(
    stopSeed(run.dailyKey, 'story-curio-rare-rings-v52:' + run.attempt + ':' + eventId, run.stop),
    RARE_RINGS_V52,
    2,
  )[0];
}

export function selectedCurioRareRing(run: RunState, eventId: string, index: CurioEquipmentOfferIndex) {
  const base = storyCurioRareRingOffers(run, eventId)[index];
  if (!base) return;
  const definition = equipmentItem(base);
  if (!definition || definition.rarity !== 'Rare' || definition.slot !== 'ring') return;
  const owned = Object.fromEntries(run.character.inventory.map(({ id }) => [id, 0]));
  const id = nextJewelryId(owned, base);
  if (id) return { id, name: definition.name, slot: definition.slot };
}
