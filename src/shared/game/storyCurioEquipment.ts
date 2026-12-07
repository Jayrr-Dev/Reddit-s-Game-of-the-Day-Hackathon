import { equipmentItem, ECLIPSE_SHELL, implementedEquipment, CRUCIBLE_MITT, BELL_OF_THE_UNBOUND, FERRYMAN_DUE, SUNCLAY_RING, UNNAMED_RING } from './equipmentCatalog.ts';
import { nextJewelryId } from './jewelryCopies.ts';
import { stopSeed } from './kingdom.ts';
import { nextInt, pickDistinct, pickOne } from './rng.ts';
import type { StoryCurioChoice } from './storyCurios.ts';
import type { RunState } from './run.ts';
import { curioBagCanFitNewStack } from './storyCurioWorldItems.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';

// The live general equipment pool's eligible Rare rings at v52. A future
// catalogue change must not reshuffle offers in an already-issued Story run.
const RARE_RINGS_V52 = [
  'vr-r030', 'vr-r033', 'vr-r037', 'vr-r038', 'vr-r039', 'vr-r040',
  'vr-r041', 'vr-r042', 'vr-r043', 'vr-r044', 'vr-r045', 'vr-r048',
  'vr-r049', 'vr-r051', 'vr-r056', 'vr-r058', 'vr-r063', 'vr-r065',
] as const;

export type CurioEquipmentStake = { minimumRarity?: 'Rare' | 'Epic'; allowEquipped?: true };
export type CurioSalvagePool = 'court' | 'glassworkers' | 'roost' | 'ivenAmulets' | 'differentSlot' | 'uncondemned' | 'poisonEquipment';
export type CurioEquipmentSalvage = { kind: 'equipmentSalvage'; pool: CurioSalvagePool; wager?: { chance: 55; miss: string } };

// Seeded tables contain regular, obtainable catalog items only. Keep authored membership fixed.
const SALVAGE_POOLS_V52 = {
  // Ordinary Rare jewelry that boosts Poison application or damage. Dedicated
  // quest and secret-boss jewelry stays exclusive to its original encounter.
  poisonEquipment: ['vr-a010', 'vr-a011'],
  ivenAmulets: ['vr-a021', 'vr-a023', 'vr-a025', 'vr-a026', 'vr-a029', 'vr-a031'],
  uncondemned: [...RARE_RINGS_V52, 'vr-r057', 'vr-r064', 'vr-r066', 'vr-r067', 'vr-a021', 'vr-a023', 'vr-a025', 'vr-a026', 'vr-a029', 'vr-a030', 'vr-a031', 'vr-a032'],
  court: ['vr-r057', 'vr-r060', 'vr-r064', 'vr-r067', 'vr-a030', 'vr-a031'],
  glassworkers: ['vr-r051', 'vr-r056', 'vr-r057', 'vr-r061', 'vr-r066', 'vr-a022', 'vr-a030'],
  roost: ['vr-r040', 'vr-r056', 'vr-r058', 'vr-r065', 'vr-r068', 'vr-a022', 'vr-a023', 'vr-a031'],
  differentSlot: [...RARE_RINGS_V52, 'vr-r057', 'vr-r060', 'vr-r064', 'vr-r066', 'vr-a021', 'vr-a022',
    'vr-a023', 'vr-a024', 'vr-a025', 'vr-a026', 'vr-a027', 'vr-a030', 'vr-a031', 'vr-a028', 'vr-a029'],
} as const;
const isRarePlus = (rarity: string) => rarity === 'Rare' || rarity === 'Epic' || rarity === 'Legendary';

function salvageCandidates(effect: CurioEquipmentSalvage, surrendered?: string, run?: RunState) {
  const held = (effect.pool === 'uncondemned' || effect.pool === 'poisonEquipment') && run ? new Set(run.character.inventory.map(item => equipmentItem(item.id)?.id)) : undefined;
  const stake = equipmentItem(surrendered);
  const ids: readonly string[] = SALVAGE_POOLS_V52[effect.pool];
  return ids.flatMap(id => {
    const def = implementedEquipment.find(candidate => candidate.id === id);
    return def && !held?.has(def.id) && isRarePlus(def.rarity) && (effect.pool !== 'court' || def.rarity === 'Epic') &&
      def.id !== stake?.id && (effect.pool !== 'differentSlot' || !!stake && def.slot !== stake.slot) ? [def] : [];
  });
}

/** The picker and signed action resolve against the same exact copy IDs. */
export function storyCurioEquipmentStakeChoices(run: RunState, option: StoryCurioChoice) {
  const stake = option.equipmentStake;
  if (!stake) return [];
  const { inventory, equipment } = run.character;
  return inventory.filter(item => {
    const def = equipmentItem(item.id);
    return def?.implemented && !(equipment.broken ?? []).includes(item.id) &&
      (!stake.minimumRarity || (stake.minimumRarity === 'Epic' ? ['Epic', 'Legendary'].includes(def.rarity) : isRarePlus(def.rarity))) &&
      (stake.allowEquipped || equipment.amulet !== item.id && !equipment.rings.includes(item.id)) &&
      (option.effect.kind !== 'equipmentSalvage' || salvageCandidates(option.effect, item.id, run).length > 0);
  });
}


export function canGrantCurioEquipmentSalvage(run: RunState, effect: CurioEquipmentSalvage, hasStake: boolean) {
  return (hasStake && !effect.wager || curioBagCanFitNewStack(run)) &&
    (effect.pool === 'differentSlot' ? hasStake : salvageCandidates(effect, undefined, run).length > 0);
}

/** Draw and coin-flip use separate deterministic streams; the caller commits both in one reducer step. */
export function resolveCurioEquipmentSalvage(run: RunState, effect: CurioEquipmentSalvage, eventId: string, surrendered?: string) {
  const source = ':' + run.attempt + ':' + eventId;
  if (effect.wager && nextInt(stopSeed(rewardSeedKey(run), 'curio-equipment-stake-v52' + source, run.stop), 100)[0] >= effect.wager.chance) {
    return { miss: effect.wager.miss };
  }
  const pool = salvageCandidates(effect, surrendered, run);
  if (!pool.length) return;
  const [def] = pickOne(stopSeed(rewardSeedKey(run), 'curio-equipment-salvage-v52' + source, run.stop), pool);
  const owned = Object.fromEntries(run.character.inventory.map(({ id }) => [id, 0]));
  const id = nextJewelryId(owned, def.id);
  if (id) return { item: { id, name: def.name, slot: def.slot } };
}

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
  return pickDistinct(stopSeed(rewardSeedKey(run), 'story-curio-pella-rings-v52:' + run.attempt + ':' + eventId, run.stop), pool, 3)[0];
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
    stopSeed(rewardSeedKey(run), 'story-curio-legendary-equipment-v52:' + run.attempt + ':' + eventId, run.stop),
    LEGENDARY_EQUIPMENT_V52.filter(id => !held.has(id)), 2,
  )[0];
}
/** Single seeded payment receipt; no offer list, player index, or duplicate base item. */
export function randomStoryCurioLegendaryEquipment(run: RunState, eventId: string) {
  if (!curioBagCanFitNewStack(run)) return;
  const held = new Set(run.character.inventory.map(item => equipmentItem(item.id)?.id));
  const [picked] = pickDistinct(stopSeed(rewardSeedKey(run), 'story-curio-single-legendary-v52:' + run.attempt + ':' + eventId, run.stop),
    LEGENDARY_EQUIPMENT_V52.filter(id => !held.has(id)), 1)[0];
  const item = picked && equipmentItem(picked);
  if (item) return { id: item.id, name: item.name, slot: item.slot };
}

export type FixedCurioEquipment = typeof BELL_OF_THE_UNBOUND | typeof SUNCLAY_RING | typeof FERRYMAN_DUE | typeof UNNAMED_RING | typeof CRUCIBLE_MITT | typeof ECLIPSE_SHELL;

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
    stopSeed(rewardSeedKey(run), 'story-curio-rare-rings-v52:' + run.attempt + ':' + eventId, run.stop),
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

/** The duel is seeded before combat; its prize is only granted after victory. */
export function rollColossusAmulet(run: RunState, eventId: string) {
  if (!curioBagCanFitNewStack(run)) return;
  const owned = Object.fromEntries(run.character.inventory.map(({ id }) => [id, 0]));
  const pool = LEGENDARY_EQUIPMENT_V52.flatMap(base => {
    const def = equipmentItem(base);
    if (!def?.implemented || def.slot !== 'amulet' || def.rarity !== 'Legendary') return [];
    const id = nextJewelryId(owned, base);
    return id ? [{ id, name: def.name, slot: def.slot }] : [];
  });
  if (!pool.length) return;
  return pickOne(stopSeed(rewardSeedKey(run), 'colossus-amulet:' + run.attempt + ':' + eventId, run.stop), pool)[0];
}
