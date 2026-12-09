import { scaleStoryCurioAmount, storyCurioModifierPercent, type StoryCurioFight } from './storyCurioTimedModifiers.ts';
import { bossPassiveTrade } from './bossEquipment.ts';
import { storyCurioRelicHealingReduction, type StoryCurioRelicId } from './storyCurioRelics.ts';
import { AZRAELS_REMEMBRANCE, equipmentValue, STARTER_AMULET_NAME } from './equipmentCatalog.ts';
import { shopAmuletBonus } from './amuletBonuses.ts';
import { healingSkillBonusOf, isSkillPick, restoreSkillPurchase, type SkillPick } from './skills.ts';
import type { CombatState } from './types.ts';
import type { BorrowedStats } from './borrowedPowers.ts';
import { PLAYER_MAX_HP, PLAYER_HP_CAP, LEGACY_PLAYER_HP_CAP, CARDS_PER_TURN, LEGACY_CARDS_PER_TURN, RESERVE_ENERGY_SLOTS, XP_PER_VICTORY } from './rules.ts';

export const TRAITS = [
  'vigor',
  'strength',
  'dexterity',
  'intelligence',
  'scorn',
  'endurance',
] as const;
export type TraitId = (typeof TRAITS)[number];
/** The name players see for each trait. Ids stay fixed because saves store them. */
export const TRAIT_LABELS: Record<TraitId, string> = {
  vigor: 'Vigor',
  strength: 'Strength',
  dexterity: 'Dexterity',
  intelligence: 'Intelligence',
  scorn: 'Malevolence',
  endurance: 'Endurance',
};
export type Traits = Record<TraitId, number>;
export type TraitPath = 'left' | 'hybrid' | 'right';
type PathRanks = Record<TraitPath, number>;
export type TraitPaths = Partial<Record<TraitId, PathRanks>>;
export const isTraitPath = (path: unknown): path is TraitPath => path === 'left' || path === 'hybrid' || path === 'right';
export const TRAIT_CAP = 64;
export const traitPathCap = (trait: TraitId, path: TraitPath) =>
  (trait === 'vigor' && path === 'left') || (trait === 'endurance' && path === 'right') ? 52 : TRAIT_CAP;
export type TraitNodes = Partial<Record<TraitId, number[]>>;
const nodeIds = Array.from({ length: TRAIT_CAP }, (_, index) => index + 1);
const prefixes = Array.from({ length: TRAIT_CAP + 1 }, (_, count) => nodeIds.slice(0, count));
export const isTraitNode = (id: unknown): id is number => isTraitRank(id) && id > 0;
export const traitNodeIds = (traits: Partial<Traits>, nodes: TraitNodes | undefined, trait: TraitId): readonly number[] =>
  nodes?.[trait] ?? prefixes[traits[trait] ?? 0]!;
export const LEVEL_CAP = 100;
const LEGACY_RUN_LEVEL_CAP = 70;
const LEGACY_TRAIT_POINTS_PER_LEVEL = 3;
const TRAIT_POINTS_PER_LEVEL = 2;
export const RING_SLOT_COUNT = 5;
export const isRingIndex = (n: unknown): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < RING_SLOT_COUNT;
export type RingProgress = { bossWins: number; rareSlots: number[] };
export const trainingRingProgress = (): RingProgress => ({ bossWins: RING_SLOT_COUNT, rareSlots: [] });
/** All five ring slots are open from the start (Sam, 2026-12-08: "let me equip stuff whenever"). */
export const ringSlotUnlocked = (_character: CharacterState, index: number): boolean => isRingIndex(index);
export const IRON_RING_RESERVE = 1;
export const TRAVELERS_AMULET_DRAW = 1;
export const ringSlotAccepts = (character: CharacterState, index: number, itemId: string) =>
  (index === 0 && (itemId === 'iron-ring' || itemId === AZRAELS_REMEMBRANCE)) || ringSlotUnlocked(character, index);
export type EquipmentSlot = 'ring' | 'amulet';
type Item = { id: string; name: string; slot: EquipmentSlot };
export type CharacterState = {
  skillPicks?: SkillPick[];
  /** Retained only by runs started before the progression update. */
  legacyProgression?: true;
  scaledExperience?: true;
  /** Earns 1 skill point every second level instead of every level (Conquest v123 runs and the profile). */
  halfSkillPoints?: true;
  /** Daily modifiers can double the rate, independently of the base rate. */
  doubleSkillPoints?: true;
  /** New final skill ranks cost 5 points. Existing paid ranks retain their price. */
  fivePointCapstones?: true;
  level: number;
  xp: number;
  traits: Traits;
  traitNodes?: TraitNodes;
  /** Trait nodes locked in by Save traits; only a respec can refund them. */
  savedTraitNodes?: TraitNodes;
  /** Retained only while replaying historical three-path actions. */
  traitPaths?: TraitPaths;
  highestVigorHp?: number;
  highestEquipmentHpBonus?: number;
  legacyVigor?: true;
  /** New Conquest runs spend two points on nodes that grant Max HP. */
  twoPointVigor?: true;
  balancedTraitBoard?: true;
  /** Runs issued from Conquest v65 use the reworked Intelligence board. */
  arcaneCharge?: true;
  /** Conquest v76+: Strength and Dexterity arms raise their own edge (Blunt/Sharp, Arrow/Bolt). */
  edgeArms?: true;
  /** Conquest v79+: every damage trait's arms raise only their own side. */
  specificArms?: true;
  legacyTraitLayout?: true;
  legacyRetainNodes?: true;
  legacyEnduranceDraw?: true;
  /** Highest Vigor already credited to current HP, including refunded ranks. */
  highestVigor?: number;
  ringProgress: RingProgress;
  inventory: Item[];
  equipment: { rings: (string | null)[]; amulet: string | null; broken?: string[]; charges?: Record<string, number>;
    artifactRule?: import('./hellArtifactRelics.ts').HellRelicRule; legacyTravelersDraw?: true };
};

export type Equipment = CharacterState['equipment'];
export const starterEquipment = (): Equipment => ({
  rings: ['iron-ring', ...Array<string | null>(RING_SLOT_COUNT - 1).fill(null)],
  amulet: null,
});
export const STARTER_ITEMS: readonly Item[] = [
  { id: 'iron-ring', name: 'Iron Ring', slot: 'ring' },
  { id: 'travelers-amulet', name: STARTER_AMULET_NAME, slot: 'amulet' },
];
export const createCharacter = (ringProgress: RingProgress = {bossWins: 0, rareSlots: []}): CharacterState => ({
  ringProgress,
  level: 1,
  xp: 0,
  traits: {
    vigor: 0,
    strength: 0,
    dexterity: 0,
    intelligence: 0,
    scorn: 0,
    endurance: 0,
  },
  inventory: STARTER_ITEMS.map((item) => ({ ...item })),
  equipment: starterEquipment(),
});
export const isTrait = (id: unknown): id is TraitId =>
  TRAITS.some((trait) => trait === id);
export const traitNodeCost = (character: CharacterState, trait: TraitId, node: number): number =>
  character.twoPointVigor && trait === 'vigor' &&
    (buildNodeGains(character, trait, node).maxHp ?? 0) > 0 ? 2 : 1;

const traitSelectionCost = (character: CharacterState, trait: TraitId, nodes: readonly number[]) =>
  trait === 'vigor' && character.twoPointVigor
    ? nodes.reduce((sum, node) => sum + traitNodeCost(character, trait, node), 0)
    : nodes.length;

export const traitPointsAvailable = (character: CharacterState) =>
  (character.legacyProgression ? LEGACY_TRAIT_POINTS_PER_LEVEL : TRAIT_POINTS_PER_LEVEL) * character.level -
  TRAITS.reduce((sum, trait) => sum + traitSelectionCost(character, trait, traitNodeIds(character.traits, character.traitNodes, trait)), 0);

export const isTraitRank = (rank: unknown): rank is number =>
  typeof rank === 'number' && Number.isInteger(rank) && rank >= 0 && rank <= TRAIT_CAP;

function withNodes(character: CharacterState, trait: TraitId, ids: number[]): CharacterState {
  const traitNodes = { ...character.traitNodes };
  if (ids.every((node, i) => node === i + 1)) delete traitNodes[trait];
  else traitNodes[trait] = ids;
  const next: CharacterState = { ...character, traits: { ...character.traits, [trait]: ids.length } };
  if (Object.keys(traitNodes).length) next.traitNodes = traitNodes;
  else delete next.traitNodes;
  if (character.traitPaths?.[trait]) {
    next.traitPaths = { ...character.traitPaths };
    delete next.traitPaths[trait];
    if (!Object.keys(next.traitPaths).length) delete next.traitPaths;
  }
  if (trait === 'vigor') {
    const before = traitMaxHp(character, character.traits, character.traitNodes);
    const after = traitMaxHp(character, next.traits, next.traitNodes);
    next.highestVigor = Math.max(character.highestVigor ?? character.traits.vigor, ids.length);
    next.highestVigorHp = Math.max(character.highestVigorHp ?? traitMaxHp(character, { vigor: character.highestVigor ?? 0 }), before, after);
  }
  return next;
}

export const isTwoPathTrait = (trait: TraitId) => trait === 'vigor' || trait === 'strength' || trait === 'dexterity' || trait === 'intelligence' || trait === 'scorn';

export type TraitArm = 'left' | 'right' | 'mixed';
type BoardArms = Record<TraitArm, number[]>;
const armNames: readonly TraitArm[] = ['left', 'right', 'mixed'];
// Keep the saved Endurance node IDs stable when tuning their rewards.
const enduranceArms: BoardArms = {
  left: [7, 12, 22, 35, 14, 53, 57, 43, 39, 41, 50, 36, 21, 60, 55, 49, 28, 25, 13, 9, 5],
  right: [62, 4, 31, 52, 15, 24, 3, 8, 58, 45, 51, 38, 23, 29, 34, 18, 30, 42, 2, 16, 48],
  mixed: [63, 10, 61, 56, 26, 27, 44, 59, 11, 6, 47, 33, 17, 54, 37, 19, 40, 46, 20, 32, 64],
};
const enduranceTips = Object.values(enduranceArms).map(arm => arm[arm.length - 1]!);
const boards = new Map<string, BoardArms>();

/** Node IDs in purchase order, from the shared junction to each curl's tip. */
export function traitNodeArms(trait: TraitId, legacy = false): Readonly<Record<TraitArm, readonly number[]>> {

  const key = trait + ':' + legacy;
  const cached = boards.get(key);
  if (cached) return cached;
  const arms = trait === 'endurance'
    ? { left: [...enduranceArms.left], right: [...enduranceArms.right], mixed: [...enduranceArms.mixed] }
    : distributeTraitNodes(trait, legacy);
  for (const arm of armNames) {
    arms[arm].sort((a, b) => baseRewardShare(trait, a, legacy) - baseRewardShare(trait, b, legacy) || a - b);
  }
  if (!legacy && isTwoPathTrait(trait)) {
    // Keep the side-arm IDs and purchase order. Reuse the old hybrid IDs as extensions.
    const retired = arms.mixed.splice(0);
    const leftCount = 11;
    retired.forEach((id, i) => {
      const goesLeft = Math.floor((i + 1) * leftCount / retired.length) > Math.floor(i * leftCount / retired.length);
      arms[goesLeft ? 'left' : 'right'].push(id);
    });
  }
  boards.set(key, arms);
  return arms;
}

/** A node's share of its trait's total bonus, from the given curves. */
const shareOf = (curves: [StatKey, number[]][], id: number) =>
  curves.reduce((sum, [, curve]) => sum + (curve[id]! - curve[id - 1]!) / curve[TRAIT_CAP]!, 0);
/** The share under the original schedule; it fixes each arm's purchase order. */
const baseRewardShare = (trait: TraitId, id: number, legacy: boolean) => shareOf(baseCurvesFor(trait, legacy || trait === 'strength' || trait === 'scorn' || trait === 'dexterity'), id);
/** The share a node pays now (after the arm reward pattern). */
export function traitRewardShare(trait: TraitId, id: number): number {
  return shareOf(rewardCurves(trait), id);
}

function distributeTraitNodes(trait: TraitId, legacy: boolean): BoardArms {
  const arms: BoardArms = { left: [], right: [], mixed: [] };
  const families = { left: [] as number[], right: [] as number[] };
  const blank: number[] = [];
  const base = baseCurvesFor(trait, legacy || trait === 'strength' || trait === 'scorn' || trait === 'dexterity');
  const leftStat = base[0]![0];
  // The shared reward is paid once. Keep the last original reward on the mixed path.
  for (const id of nodeIds.slice(1, -1)) {
    const gain = nodeGainsFrom(base, id);
    if (gain[leftStat]) families.left.push(id);
    else if (Object.keys(gain).length) families.right.push(id);
    else blank.push(id);
  }
  blank.forEach((id, index) => arms[armNames[index % 3]!].push(id));
  arms.mixed.push(TRAIT_CAP);
  const armLength = (TRAIT_CAP - 1) / 3;
  const mixedSpaces = armLength - arms.mixed.length;
  const mixedLeft = Math.round(mixedSpaces * families.left.length / (families.left.length + families.right.length));
  const overflow: number[] = [];
  for (const side of ['left', 'right'] as const) {
    const ids = families[side];
    const toMix = side === 'left' ? mixedLeft : mixedSpaces - mixedLeft;
    // Sample throughout the original schedule so all arms include early and late rewards.
    const remaining: number[] = [];
    ids.forEach((id, i) => {
      if (Math.floor((i + 1) * toMix / ids.length) > Math.floor(i * toMix / ids.length)) arms.mixed.push(id);
      else remaining.push(id);
    });
    const spaces = Math.min(remaining.length, armLength - arms[side].length);
    remaining.forEach((id, i) => {
      if (Math.floor((i + 1) * spaces / remaining.length) > Math.floor(i * spaces / remaining.length)) arms[side].push(id);
      else overflow.push(id);
    });
  }
  for (const arm of armNames) {
    arms[arm].push(...overflow.splice(0, armLength - arms[arm].length));
  }
  return arms;
}

/** Preserve each curl's purchased length when importing independently chosen nodes. */
export function normalizeTraitNodeIds(trait: TraitId, ids: readonly number[], legacy = false): number[] {
  const owned = new Set(ids.filter(isTraitNode));
  if (!owned.size) return [];
  const arms = Object.values(traitNodeArms(trait, legacy));
  const counts = arms.map(arm => arm.filter(id => owned.has(id)).length);
  if (!owned.has(1)) {
    const mostInvested = counts.indexOf(Math.max(...counts));
    counts[mostInvested] = counts[mostInvested]! - 1;
  }
  return [1, ...arms.flatMap((arm, i) => arm.slice(0, counts[i]))].sort((a, b) => a - b);
}

// --- SAVED TRAITS ---
/** True when Save traits locked this node in. */
export const isTraitNodeSaved = (character: CharacterState, trait: TraitId, node: number): boolean =>
  character.savedTraitNodes?.[trait]?.includes(node) ?? false;

/** Nodes spent since the last save (what Save traits would lock in). */
export const unsavedTraitNodeCount = (character: CharacterState): number =>
  TRAITS.reduce((sum, trait) => sum + traitNodeIds(character.traits, character.traitNodes, trait)
    .filter(node => !isTraitNodeSaved(character, trait, node)).length, 0);

/** Locks every spent trait node in; afterwards only a respec refunds them. */
export function saveTraits(character: CharacterState): CharacterState {
  if (!unsavedTraitNodeCount(character)) return character;
  const savedTraitNodes: TraitNodes = {};
  for (const trait of TRAITS) {
    const ids = traitNodeIds(character.traits, character.traitNodes, trait);
    if (ids.length) savedTraitNodes[trait] = [...ids];
  }
  return { ...character, savedTraitNodes };
}

// --- RESPEC ---
/**
 * Refunds every trait point and lifts the Save traits lock. Vigor HP
 * already credited stays credited (highestVigor), so re-spending Vigor
 * cannot raise max HP twice.
 */
export function respecTraits(character: CharacterState): CharacterState {
  const { savedTraitNodes: _lock, traitNodes: _nodes, traitPaths: _paths, ...rest } = character;
  return { ...rest, highestVigor: character.highestVigor ?? character.traits.vigor, traits: createCharacter().traits };
}

/** Refunds every skill point (the tree is bought again from scratch). */
export const respecSkills = (character: CharacterState): CharacterState => ({ ...character, skillPicks: [] });

/** Keeps only saved (locked) nodes the restored character still owns. */
function restoreSavedTraitNodes(saved: unknown, traits: Traits, owned: TraitNodes): TraitNodes | undefined {
  if (!saved || typeof saved !== 'object') return undefined;
  const kept: TraitNodes = {};
  for (const trait of TRAITS) {
    const raw = (saved as TraitNodes)[trait];
    if (!Array.isArray(raw)) continue;
    const ids = isTwoPathTrait(trait) ? normalizeTraitNodeIds(trait, raw) : raw;
    const have = traitNodeIds(traits, owned, trait);
    const valid = ids.filter(id => isTraitNode(id) && have.includes(id));
    if (valid.length) kept[trait] = valid;
  }
  return Object.keys(kept).length ? kept : undefined;
}

type NodeBlocker = { kind: 'prerequisite' | 'dependent'; node: number } | { kind: 'invalid' | 'points' | 'unchanged' | 'saved' };
export function traitNodeBlocker(character: CharacterState, trait: TraitId, node: number, owned: boolean): NodeBlocker | undefined {
  if (!isTrait(trait) || !isTraitNode(node) || typeof owned !== 'boolean') return { kind: 'invalid' };
  const selected = traitNodeIds(character.traits, character.traitNodes, trait);
  if (selected.includes(node) === owned) return { kind: 'unchanged' };
  if (!owned && isTraitNodeSaved(character, trait, node)) return { kind: 'saved' };
  if (node === 1) {
    const dependent = selected.find(id => id !== 1);
    if (!owned && dependent !== undefined) return { kind: 'dependent', node: dependent };
    return owned && traitPointsAvailable(character) < traitNodeCost(character, trait, node) ? { kind: 'points' } : undefined;
  }
  if (owned && !selected.includes(1)) return { kind: 'prerequisite', node: 1 };
  const arm = Object.values(traitNodeArms(trait, character.legacyTraitLayout)).find(ids => ids.includes(node))!;
  const index = arm.indexOf(node);
  const previous = arm[index - 1];
  const next = arm[index + 1];
  if (owned && previous !== undefined && !selected.includes(previous)) return { kind: 'prerequisite', node: previous };
  if (!owned && next !== undefined && selected.includes(next)) return { kind: 'dependent', node: next };
  if (owned && traitPointsAvailable(character) < traitNodeCost(character, trait, node)) return { kind: 'points' };
  return undefined;
}

export const canSetTraitNode = (character: CharacterState, trait: TraitId, node: number, owned: boolean) =>
  !traitNodeBlocker(character, trait, node, owned);

/** Address the node itself so duplicate actions and free refunds are idempotent. */
export function setTraitNode(character: CharacterState, trait: TraitId, node: number, owned: boolean): CharacterState {
  if (!canSetTraitNode(character, trait, node, owned)) return character;
  const selected = traitNodeIds(character.traits, character.traitNodes, trait);
  return withNodes(character, trait, owned ? [...selected, node].sort((a, b) => a - b) : selected.filter(id => id !== node));
}

/** Historical specialist actions rebuild the corresponding original-node selection. */
export function setTraitPathRank(character: CharacterState, trait: TraitId, path: TraitPath, rank: number): CharacterState {
  if (!isTrait(trait) || !isTraitPath(path) || !isTraitRank(rank) || rank > traitPathCap(trait, path)) return character;
  const previous = character.traitPaths?.[trait] ?? { left: 0, hybrid: character.traits[trait], right: 0 };
  const allocation = { ...previous, [path]: rank };
  const count = allocation.left + allocation.hybrid + allocation.right;
  if (rank === previous[path] || count > TRAIT_CAP) return character;
  const nodes = normalizeTraitNodeIds(trait, migratePathNodes(trait, allocation, character.legacyTraitLayout), character.legacyTraitLayout);
  const currentCost = traitSelectionCost(character, trait, traitNodeIds(character.traits, character.traitNodes, trait));
  if (traitSelectionCost(character, trait, nodes) - currentCost > traitPointsAvailable(character)) return character;
  const next = withNodes(character, trait, nodes);
  if (allocation.left || allocation.right) next.traitPaths = { ...next.traitPaths, [trait]: allocation };
  return next;
}

export const setTraitRank = (character: CharacterState, trait: TraitId, rank: number): CharacterState =>
  setTraitPathRank(character, trait, 'hybrid', rank);
export const allocateTrait = (character: CharacterState, trait: TraitId): CharacterState =>
  setTraitRank(character, trait, (character.traitPaths?.[trait]?.hybrid ?? character.traits[trait]) + 1);

export const equipItem = (
  character: CharacterState,
  slot: EquipmentSlot,
  id: string | null,
  ringIndex = 0
): CharacterState => {
  const { equipment } = character;
  if (id !== null && equipment.broken?.includes(id)) return character;
  if (
    id !== null &&
    !character.inventory.some((item) => item.slot === slot && item.id === id)
  )
    return character;
  if (slot === 'amulet') {
    return equipment.amulet === id
      ? character
      : { ...character, highestEquipmentHpBonus: Math.max(character.highestEquipmentHpBonus ?? 0, equipmentValue({ ...equipment, amulet: id }, 'maxHp')), equipment: { ...equipment, amulet: id } };
  }
  if (
    slot !== 'ring' ||
    !isRingIndex(ringIndex) ||
    (id !== null && !ringSlotAccepts(character, ringIndex, id)) ||
    equipment.rings[ringIndex] === id
  )
    return character;
  // Each inventory ID is a physical item. Moving it frees its old slot.
  const rings = equipment.rings.map((current, i) =>
    i === ringIndex ? id : current === id ? null : current
  );
  return { ...character, equipment: { ...equipment, rings } };
};

/** Destroys one owned ring or amulet, taking it out of any slot it was worn in. */
export const discardItem = (character: CharacterState, id: string): CharacterState => {
  if (!character.inventory.some((item) => item.id === id)) return character;
  const { rings, amulet } = character.equipment;
  return {
    ...character,
    inventory: character.inventory.filter((item) => item.id !== id),
    equipment: {
      ...character.equipment,
      rings: rings.map((current) => (current === id ? null : current)),
      amulet: amulet === id ? null : amulet,
    },
  };
};


/** A rising curve: early gains teach the systems; high ranks take longer. */
function levelXpThreshold(level: number, scaled = false) {
  const steps = level - 1;
  return scaled ? 260 + 14 * steps + Math.floor(steps * steps / 5) : 100 + 5 * steps;
}

/** XP required from this level to the next; zero at the cap. */
export const xpToNextLevel = (level: number, legacyProgression = false, scaled = false) =>
  level >= (legacyProgression ? LEGACY_RUN_LEVEL_CAP : LEVEL_CAP) ? 0 : levelXpThreshold(level, scaled);
export const awardCharacterVictory = (
  character: CharacterState, xp = XP_PER_VICTORY
): CharacterState => {
  const cap = character.legacyProgression ? LEGACY_RUN_LEVEL_CAP : LEVEL_CAP;
  if (character.level >= cap) return character;
  return { ...character, ...progressAt(character.level, character.xp + xp, cap, !!character.scaledExperience) };
};

/** Walk cumulative XP forward from a known level. */
function progressAt(level: number, xp: number, cap: number, scaled = false) {
  while (level < cap && xp >= levelXpThreshold(level, scaled)) {
    xp -= levelXpThreshold(level, scaled);
    level++;
  }
  return { level, xp: level === cap ? 0 : xp };
}

/** Preserve the level and progress already earned at the changeover. */
export function progressionFromWins(wins: number, legacyProgression = false, xpStartWins?: number, bonusXp = 0) {
  const count = Math.max(0, Math.floor(wins));
  const cap = legacyProgression ? LEGACY_RUN_LEVEL_CAP : LEVEL_CAP;
  if (xpStartWins === undefined) return progressAt(1, count * XP_PER_VICTORY + bonusXp, cap);
  const migratedAt = Math.min(count, Math.max(0, Math.floor(xpStartWins)));
  const { level, xp } = progressAt(1, migratedAt * XP_PER_VICTORY, cap);
  const carried = Math.floor(xp * levelXpThreshold(level, true) / levelXpThreshold(level));
  return progressAt(level, carried + (count - migratedAt) * XP_PER_VICTORY + bonusXp, cap, true);
}

// --- PROFILE LEVEL SYNC ---
/** Lifetime totals that decide the one player level (profile and run share it). */
export type ProfileLevelTotals = { wins: number; xpStartWins: number; bonusXp: number };

/** Raise a run character to the profile level; never lowers it. Old fixed-curve runs keep their own level. */
export function syncProfileLevel(character: CharacterState, totals: ProfileLevelTotals): CharacterState {
  if (character.legacyProgression || !character.scaledExperience) return character;
  const target = progressionFromWins(totals.wins, false, totals.xpStartWins, totals.bonusXp);
  const isAhead = target.level > character.level || (target.level === character.level && target.xp > character.xp);
  return isAhead ? { ...character, ...target } : character;
}

/** Preserve build proportions with integer quotas and stable trait-order ties. */
function fitLegacyBuild(traits: Traits, spent: number, budget: number): Traits {
  if (spent <= budget) return traits;
  const adjusted = { ...traits };
  const shares = TRAITS.map(id => {
    const numerator = traits[id] * budget;
    adjusted[id] = Math.floor(numerator / spent);
    return { id, remainder: numerator % spent };
  });
  const remaining = budget - TRAITS.reduce((sum, id) => sum + adjusted[id], 0);
  shares.sort((a, b) => b.remainder - a.remainder);
  for (const share of shares.slice(0, remaining)) adjusted[share.id]++;
  return adjusted;
}

export const restoreCharacter = (value: unknown, training = false): CharacterState => {
  const fresh: CharacterState = { ...createCharacter(training ? trainingRingProgress() : undefined), ...(training && { fivePointCapstones: true }) };
  if (!value || typeof value !== 'object') return fresh;
  const { level, xp, traits, equipment } = value as CharacterState;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    level > LEVEL_CAP ||
    !Number.isInteger(xp) ||
    xp < 0 ||
    xp >= (level === LEVEL_CAP ? 1 : levelXpThreshold(level)) ||
    !traits ||
    !TRAITS.every(
      (id) =>
        Number.isInteger(traits[id]) &&
        traits[id] >= 0 &&
        traits[id] <= TRAIT_CAP
    )
  )
    return fresh;
  const spent = TRAITS.reduce((sum, id) => sum + traits[id], 0);
  if (spent > level * LEGACY_TRAIT_POINTS_PER_LEVEL) return fresh;
  const restoredLevel = level;
  // Older saves could spend three points per level. Keep the build, trimming only its excess allocation.
  const restoredTraits = fitLegacyBuild(traits, spent, restoredLevel * TRAIT_POINTS_PER_LEVEL);
  const savedItems = (value as Partial<CharacterState>).inventory;
  const inventory = Array.isArray(savedItems)
    ? savedItems.filter(
        (item, index) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          (item.slot === 'ring' || item.slot === 'amulet') &&
          savedItems.findIndex((other) => other?.id === item.id) === index
      ).map(item => item.id === 'travelers-amulet' ? { ...item, name: STARTER_AMULET_NAME } : item)
    : fresh.inventory;
  const savedProgress = (value as Partial<CharacterState>).ringProgress;
  const ringProgress = training || !savedProgress ? fresh.ringProgress : {
    bossWins: Number.isSafeInteger(savedProgress.bossWins) ? Math.max(0, savedProgress.bossWins) : 0,
    rareSlots: Array.isArray(savedProgress.rareSlots) ? [...new Set(savedProgress.rareSlots.filter(n => Number.isInteger(n) && n >= 6 && n <= 10))] : [],
  };
  const { highestVigor, highestVigorHp, highestEquipmentHpBonus, traitPaths: savedPaths, traitNodes: savedNodes, savedTraitNodes: lockedNodes } = value as Partial<CharacterState>;
  const traitNodes: TraitNodes = {};
  for (const trait of TRAITS) {
    const nodes = savedNodes?.[trait];
    const allocation = savedPaths?.[trait];
    let chosen: number[] | undefined;
    if (Array.isArray(nodes) && nodes.length === traits[trait] && nodes.every(isTraitNode) && new Set(nodes).size === nodes.length)
      chosen = [...nodes].sort((a, b) => a - b);
    else if (allocation && (['left', 'hybrid', 'right'] as const).every(path =>
      isTraitRank(allocation[path]) && allocation[path] <= traitPathCap(trait, path)) &&
      allocation.left + allocation.hybrid + allocation.right === traits[trait])
      chosen = migratePathNodes(trait, allocation);
    const limited = normalizeTraitNodeIds(trait, (chosen ?? prefixes[traits[trait]]!).slice(0, restoredTraits[trait]));
    if (limited.some((id, index) => id !== index + 1)) traitNodes[trait] = limited;
  }
  const savedTraitNodes = restoreSavedTraitNodes(lockedNodes, restoredTraits, traitNodes);
  let character: CharacterState = { ...fresh, level: restoredLevel, xp: restoredLevel === LEVEL_CAP ? 0 : xp,
    ...(typeof highestEquipmentHpBonus === 'number' && Number.isInteger(highestEquipmentHpBonus) && highestEquipmentHpBonus >= 0 && highestEquipmentHpBonus <= 20 && { highestEquipmentHpBonus }),
    traits: restoredTraits, inventory, ringProgress,
    ...((value as Partial<CharacterState>).twoPointVigor === true && { twoPointVigor: true }),
    ...((value as Partial<CharacterState>).halfSkillPoints === true && { halfSkillPoints: true }),
    ...((value as Partial<CharacterState>).doubleSkillPoints === true && { doubleSkillPoints: true }),
    ...((training || (value as Partial<CharacterState>).fivePointCapstones === true) && { fivePointCapstones: true }),
    ...((training || (value as Partial<CharacterState>).balancedTraitBoard === true) && { balancedTraitBoard: true }),
    ...((training || (value as Partial<CharacterState>).arcaneCharge === true) && { arcaneCharge: true }),
    ...((training || (value as Partial<CharacterState>).edgeArms === true) && { edgeArms: true }),
    ...((training || (value as Partial<CharacterState>).specificArms === true) && { specificArms: true }),
    ...(!training && (value as Partial<CharacterState>).legacyRetainNodes === true && { legacyRetainNodes: true }),
    ...(!training && (value as Partial<CharacterState>).legacyEnduranceDraw === true && { legacyEnduranceDraw: true }),
    ...(Object.keys(traitNodes).length && { traitNodes }),
    ...(savedTraitNodes && { savedTraitNodes }),
    ...(typeof highestVigorHp === 'number' && Number.isInteger(highestVigorHp) && highestVigorHp >= PLAYER_MAX_HP && highestVigorHp <= PLAYER_HP_CAP && { highestVigorHp }),
    ...((isTraitRank(highestVigor) || restoredTraits.vigor < traits.vigor) &&
      { highestVigor: Math.max(isTraitRank(highestVigor) ? highestVigor : 0, traits.vigor) }) };
  if ('skillPicks' in value && Array.isArray(value.skillPicks)) {
    for (const pick of value.skillPicks.slice(0, restoredLevel)) {
      if (isSkillPick(pick)) character = restoreSkillPurchase(character, pick);
    }
  }
  // Rebuild explicit saved loadouts from empty slots, including deliberate unequips.
  if (equipment || !inventory.some(item => item.id === 'iron-ring' && item.slot === 'ring'))
    character.equipment = { rings: Array<string | null>(RING_SLOT_COUNT).fill(null), amulet: null,
      ...(equipment?.legacyTravelersDraw === true && { legacyTravelersDraw: true }) };
  const legacy = equipment as { ring?: string } | undefined;
  const rings = Array.isArray(equipment?.rings)
    ? equipment.rings
    : [legacy?.ring];
  rings.slice(0, RING_SLOT_COUNT).forEach((id, index) => {
    if (typeof id === 'string')
      character = equipItem(character, 'ring', id, index);
  });
  const broken: string[] | undefined = equipment?.broken?.filter(id => id === 'vr-r062' || id === 'vr-a032');
  const charge = equipment?.charges?.['vr-r062'];
  character.equipment = { ...character.equipment, ...(broken?.length && { broken: [...new Set(broken)] }),
    ...(Number.isInteger(charge) && charge !== undefined && charge >= 0 && charge <= 2 && { charges: { 'vr-r062': charge } }) };
  if (broken?.length) character.equipment.rings = character.equipment.rings.map(id => id && broken.includes(id) ? null : id);
  character = equipItem(character, 'amulet', equipment?.amulet ?? null);
  return character;
};

// A stat only advances on its own path nodes. Weight those nodes by the
// original taper, then round cumulative totals so rank 64 hits the exact cap.
function rankCurve(cap: number, eligible: (rank: number) => boolean, length = TRAIT_CAP): number[] {
  const weights = [0];
  let first = 0;
  let last = 0;
  for (let rank = 1; rank <= length; rank++) {
    const phase = rank % 16;
    const milestone = rank === length ? 4 : phase === 0 ? 3 : phase === 4 ? 2 : phase === 8 || phase === 12 ? 1.5 : 1;
    const edge = Math.abs(2 * (rank - 1) / (length - 1) - 1);
    const weight = eligible(rank) ? milestone * (1 + 1.5 * edge ** 3) : 0;
    if (weight) { first ||= rank; last = rank; }
    weights.push(weights[rank - 1]! + weight);
  }
  // Guarantee visible opening and mastery rewards, even on low-count paths.
  return weights.map((weight, rank) =>
    Math.floor((cap - 2) * weight / weights[length]! + 1e-9) +
    Number(rank >= first) + Number(rank >= last));
}

// Rank 16 of each block is always a primary milestone. The secondary
// milestones distribute smaller effects between the intervening ranks.
const vigorShield = (rank: number) => rank % 2 === 0 && rank % 8 !== 0;
const attackFlat = (rank: number) => rank % 4 === 1 || rank % 8 === 7;
const rangedAccuracy = (rank: number) => rank % 4 === 2;
const reserveRank = (rank: number) => [2, 8, 14].includes(rank % 16);
const capacityRank = (rank: number) => [4, 10, 15].includes(rank % 16);
const hpCurve = rankCurve(LEGACY_PLAYER_HP_CAP - PLAYER_MAX_HP, rank => !vigorShield(rank));
const shieldPercentCurve = rankCurve(100, vigorShield);
const attackFlatCurve = rankCurve(30, attackFlat);
const attackPercentCurve = rankCurve(100, rank => !attackFlat(rank));
const rangedPercentCurve = rankCurve(100, rank => !attackFlat(rank) && !rangedAccuracy(rank));
const accuracyCurve = rankCurve(50, rangedAccuracy);
// Redistribute existing guard to the former energy steps on the right and mixed arms.
const guardCurve = rankCurve(30, rank => rank % 16 !== 0 && !reserveRank(rank) && !capacityRank(rank))
  .map((total, id) => total - Number(id >= enduranceArms.left.at(-1)! && id < 16) + Number(id >= 32 && id < 61));
const reserveCurve = rankCurve(11, reserveRank);
const capacityCurve = rankCurve(10, capacityRank);
const afflictionMilestones = [4, 10, 16, 22, 32, 40, 48, 56, 60, 64];
const afflictionCurve = Array.from({ length: TRAIT_CAP + 1 }, (_, rank) =>
  afflictionMilestones.filter(milestone => milestone <= rank).length);
// Every non-stack rank gives at least one percentage point. Distribute the
// six remaining points across those same ranks using the usual taper.
const doubleDamageRanks = [1, 8, 20, 44, 57, 63];
const afflictionDamageCurve = afflictionCurve.map((stacks, rank) =>
  rank - stacks + doubleDamageRanks.filter(node => node <= rank).length);
const healingRewards = new Map<number, number>([
  [14, 5], [41, 1], [50, 1], [36, 1], [21, 2], [28, 7], // Guard arm
  [15, 5], [45, 1], [51, 1], [38, 1], [23, 2], [30, 7], // Energy arm
  [26, 5], [47, 2], [33, 1], [17, 1], [40, 7], // Hybrid arm
]);
const healingCurve = [0];
for (const id of nodeIds) healingCurve.push(healingCurve[id - 1]! + (healingRewards.get(id) ?? 0));
const startingEnergyCurve = Array.from({ length: TRAIT_CAP + 1 }, (_, rank) => enduranceTips.filter(id => id <= rank).length);
const baseStats = {
  maxHp: PLAYER_MAX_HP, shieldPercent: 0, meleePercent: 0, meleeFlat: 0, bluntPercent: 0, bluntFlat: 0, sharpPercent: 0, sharpFlat: 0, rangePercent: 0,
  rangeFlat: 0, arrowFlat: 0, arrowPercent: 0, boltFlat: 0, boltPercent: 0, accuracyPercent: 0, magicPercent: 0, magicFlat: 0, elementalPercent: 0, elementalStackBonus: 0, afflictionFlat: 0,
  afflictionDamagePercent: 0, statusDamagePercent: 0, statusFlat: 0, curseDamagePercent: 0, curseFlat: 0, cursePotencyPercent: 0, shieldFlat: 0, healingPercent: 0, startingEnergy: 3, retainEnergy: RESERVE_ENERGY_SLOTS,
  cardsPerTurn: CARDS_PER_TURN, handSize: 0, maxEnergy: 5,
};
type StatKey = keyof typeof baseStats;
type NodeGain = Partial<Record<StatKey, number>>;
/** The original per-rank schedules; each arm's totals come from these. */
const baseCurves: Record<TraitId, [StatKey, number[]][]> = {
  vigor: [['maxHp', hpCurve], ['shieldPercent', shieldPercentCurve]],
  strength: [['bluntFlat', rankCurve(30, rank => rank > 1 && rank % 4 === 0)],
     ['bluntPercent', rankCurve(100, rank => rank % 4 === 2)], ['sharpFlat', attackFlatCurve],
     ['sharpPercent', rankCurve(100, rank => rank > 1 && rank % 2 === 1)]],
  dexterity: [['arrowFlat', rankCurve(30, rank => rank > 1)], ['arrowPercent', rankCurve(100, rank => rank > 1)],
    ['boltFlat', rankCurve(30, rank => rank > 1)], ['boltPercent', rankCurve(100, rank => rank > 1)], ['accuracyPercent', accuracyCurve]],
  intelligence: [['magicPercent', rankCurve(100, rank => rank % 2 === 1)], ['elementalPercent', rankCurve(100, rank => rank % 2 === 0)]],
  scorn: [['statusFlat', afflictionCurve], ['statusDamagePercent', rankCurve(100, rank => rank > 1)],
    ['curseFlat', afflictionCurve], ['curseDamagePercent', afflictionDamageCurve], ['cursePotencyPercent', rankCurve(100, rank => rank > 1)]],
  endurance: [['shieldFlat', guardCurve], ['startingEnergy', startingEnergyCurve], ['retainEnergy', reserveCurve], ['maxEnergy', capacityCurve], ['healingPercent', healingCurve]],
};

const baseCurvesFor = (trait: TraitId, legacy: boolean): [StatKey, number[]][] =>
  legacy && trait === 'intelligence' ? [['magicFlat', attackFlatCurve], ['magicPercent', attackPercentCurve]]
    : legacy && trait === 'strength' ? [['meleeFlat', attackFlatCurve], ['meleePercent', attackPercentCurve]]
    : legacy && trait === 'scorn' ? [['afflictionFlat', afflictionCurve], ['afflictionDamagePercent', afflictionDamageCurve]]
    : legacy && trait === 'dexterity' ? [['rangeFlat', attackFlatCurve], ['rangePercent', rangedPercentCurve], ['accuracyPercent', accuracyCurve]] : baseCurves[trait];

// --- ARM REWARD PATTERN ---
// Along each arm, from the junction out: three small circles, then one
// worth 5 of them, repeating, and the arm's tip is worth 10. Each arm
// keeps the exact totals it had under the base schedule; only how they are
// spread along the arm changes (see packArm).
const ARM_SMALL_WEIGHT = 1;
const ARM_STEP_WEIGHT = 5;
const ARM_STEP_EVERY = 4;
const ARM_TIP_WEIGHT = 10;

/** Weight of the circle at `position` (0 = next to the junction) on an arm of `length`. */
export const armRewardWeight = (position: number, length: number): number =>
  position === length - 1 ? ARM_TIP_WEIGHT
    : (position + 1) % ARM_STEP_EVERY === 0 ? ARM_STEP_WEIGHT : ARM_SMALL_WEIGHT;

/** A node's marginal bonus on the given curves. */
function nodeGainsFrom(curves: [StatKey, number[]][], node: number): NodeGain {
  const gain: NodeGain = {};
  if (!isTraitNode(node)) return gain;
  for (const [key, curve] of curves) {
    const delta = curve[node]! - curve[node - 1]!;
    if (delta) gain[key] = delta;
  }
  return gain;
}

type RewardUnit = { key: StatKey; share: number };

/**
 * Hands an arm's reward units out to its circles so each circle's share of
 * the trait tracks its pattern weight. Every circle first gets one unit (the
 * biggest units go to the heaviest circles), then each remaining unit, largest
 * first, goes to the circle furthest below its target. Units are whole stat
 * points, so totals stay exact even for small stats like +1 affliction stack.
 */
function packArm(units: RewardUnit[], weights: readonly number[]): RewardUnit[][] {
  const totalShare = units.reduce((sum, unit) => sum + unit.share, 0);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const targets = weights.map(weight => totalShare * weight / weightSum);
  const bins: RewardUnit[][] = weights.map(() => []);
  const got = weights.map(() => 0);
  const queue = [...units].sort((a, b) => b.share - a.share);
  // Heaviest circle first; nearer the tip first on equal weight.
  const heaviest = weights.map((_, i) => i).sort((a, b) => weights[b]! - weights[a]! || b - a);
  for (const i of heaviest) {
    const unit = queue.shift();
    if (!unit) break;
    bins[i]!.push(unit);
    got[i]! += unit.share;
  }
  for (const unit of queue) {
    let best = 0;
    for (let i = 1; i < bins.length; i++)
      if (targets[i]! - got[i]! > targets[best]! - got[best]!) best = i;
    bins[best]!.push(unit);
    got[best]! += unit.share;
  }
  return bins;
}

const rewardCurveCache = new Map<string, [StatKey, number[]][]>();
/** The live curves: each arm's base totals re-spread by the arm reward pattern. */
function rewardCurves(trait: TraitId, legacy = false, legacyRetainNodes = false, legacyEnduranceDraw = false): [StatKey, number[]][] {
  const swapsRetain = trait === 'endurance' && !legacy && !legacyRetainNodes;
  const swapStat = legacyEnduranceDraw ? 'cardsPerTurn' : 'handSize';
  const cacheKey = trait + ':' + legacy + ':' + (swapsRetain ? swapStat : 'no-swap');
  const cached = rewardCurveCache.get(cacheKey);
  if (cached) return cached;
  const base = baseCurvesFor(trait, legacy);
  const delta = (curve: number[], id: number) => curve[id]! - curve[id - 1]!;
  // The junction (and any node outside the arms) keeps its base reward.
  const deltas = new Map<StatKey, number[]>(base.map(([key, curve]) =>
    [key, Array.from({ length: TRAIT_CAP + 1 }, (_, id) => (id ? delta(curve, id) : 0))]));
  const arms = traitNodeArms(trait, legacy);
  if (!legacy && (isTwoPathTrait(trait) || trait === 'endurance')) {
    const splitDamage = (arm: readonly number[]) => {
      const flat = arm.filter((_, i) => i % 3 === 1 || (trait === 'strength' && i === arm.length - 1));
      return [flat, arm.filter(id => !flat.includes(id))];
    };
    const splitAffliction = (arm: readonly number[]) => {
      const stacks = arm.filter((_, i) => i % 3 === 1).slice(0, 10);
      return [stacks, arm.filter(id => !stacks.includes(id))];
    };
    const curseRewardGroups = (arm: readonly number[]) => {
      const [stacks, rest] = splitAffliction(arm) as [number[], number[]];
      return [stacks, rest.filter((_, i) => i % 2 === 0 && i < rest.length - 1), rest.filter((_, i) => i % 2 === 1 || i === rest.length - 1)];
    };
    const dexGroups = (arm: readonly number[]) => {
      const flat = arm.filter((_, i) => i % 4 === 1 || i === arm.length - 1);
      const accuracy = arm.filter((id, i) => i % 4 === 2 && !flat.includes(id));
      return { flat, accuracy, damage: arm.filter(id => !flat.includes(id) && !accuracy.includes(id)) };
    };
    const arrows = dexGroups(arms.left);
    const bolts = dexGroups(arms.right);
    const energy = arms.right.slice(0, -1);
    const groups = trait === 'endurance' ? [
      arms.left.slice(0, -1), [arms.left.at(-1)!, arms.right.at(-1)!, arms.mixed.at(-1)!],
      energy.filter((_, i) => i % 2 === 0), energy.filter((_, i) => i % 2 === 1), arms.mixed.slice(0, -1),
    ] : trait === 'strength' ? [...splitDamage(arms.left), ...splitDamage(arms.right)]
      : trait === 'scorn' ? [...splitAffliction(arms.left), ...curseRewardGroups(arms.right)]
      : trait === 'dexterity' ? [arrows.flat, arrows.damage, bolts.flat, bolts.damage, [...arrows.accuracy, ...bolts.accuracy]] : [arms.left, arms.right];
    base.forEach(([key, curve], i) => {
      const group = groups[i]!;
      const total = curve[TRAIT_CAP]! - curve[1]!;
      const side = arms.right.includes(group[0]!) ? arms.right : arms.mixed.includes(group[0]!) ? arms.mixed : arms.left;
      if (trait === 'dexterity' && key === 'accuracyPercent') {
        for (const id of nodeIds.slice(1)) deltas.get(key)![id] = 0;
        for (const path of [arrows.accuracy, bolts.accuracy]) {
          const gain = packArm(Array.from({ length: total / 2 }, () => ({ key, share: 1 })), path.map(() => 1));
          path.forEach((id, j) => { deltas.get(key)![id] = gain[j]!.length; });
        }
        return;
      }
      const bins = packArm(Array.from({ length: total }, () => ({ key, share: 1 })),
        group.map(id => key === 'startingEnergy' ? 1 : armRewardWeight(side.indexOf(id), side.length)));
      for (const id of nodeIds.slice(1)) deltas.get(key)![id] = 0;
      group.forEach((id, index) => { deltas.get(key)![id] = bins[index]!.length; });
    });
  } else for (const arm of Object.values(arms)) {
    const units: RewardUnit[] = base.flatMap(([key, curve]) => {
      const total = arm.reduce((sum, id) => sum + delta(curve, id), 0);
      const share = 1 / (curve[TRAIT_CAP]! - curve[0]!);
      return Array.from({ length: Math.max(0, total) }, () => ({ key, share }));
    });
    const bins = packArm(units, arm.map((_, i) => armRewardWeight(i, arm.length)));
    arm.forEach((id, i) => {
      for (const [key] of base) deltas.get(key)![id] = bins[i]!.filter(unit => unit.key === key).length;
    });
  }
  // Keep the two-point Reserve node. Alternate the nine one-point nodes,
  // converting five points and leaving six on the Energy arm.
  const drawDeltas = Array<number>(TRAIT_CAP + 1).fill(0);
  if (swapsRetain) {
    const reserve = deltas.get('retainEnergy')!;
    arms.right.filter(id => reserve[id] === 1).forEach((id, i) => {
      if (i % 2 === 0) { reserve[id] = 0; drawDeltas[id] = 1; }
    });
    deltas.set(swapStat, drawDeltas);
  }
  const keys: [StatKey, number[]][] = swapsRetain ? [...base, [swapStat, drawDeltas]] : base;
  const curves = keys.map(([key, curve]): [StatKey, number[]] => {
    const live = [curve[0]!];
    for (let id = 1; id <= TRAIT_CAP; id++) live.push(live[id - 1]! + deltas.get(key)![id]!);
    return [key, live];
  });
  rewardCurveCache.set(cacheKey, curves);
  return curves;
}

/** Scale only HP from the established Vigor reward pattern; shield gains stay identical. */
const expandedVigorByLayout = new Map<boolean, [StatKey, number[]][]>();
function expandedVigorCurves(legacy: boolean): [StatKey, number[]][] {
  const cached = expandedVigorByLayout.get(legacy);
  if (cached) return cached;
  const curves = rewardCurves('vigor', legacy).map(([key, curve]): [StatKey, number[]] => [key,
    key === 'maxHp' ? curve.map(hp => Math.round(hp * (PLAYER_HP_CAP - PLAYER_MAX_HP) / (LEGACY_PLAYER_HP_CAP - PLAYER_MAX_HP))) : curve,
  ]);
  expandedVigorByLayout.set(legacy, curves);
  return curves;
}

const balancedTotals: Partial<Record<TraitId, readonly [StatKey, number, readonly StatKey[]][]>> = {
  vigor: [['maxHp', 260, ['maxHp']], ['shieldPercent', 45, ['shieldPercent']]],
  strength: [['meleePercent', 230, ['sharpPercent', 'bluntPercent']], ['meleeFlat', 70, ['sharpFlat', 'bluntFlat']]],
  dexterity: [['rangePercent', 375, ['arrowPercent', 'boltPercent']], ['rangeFlat', 110, ['arrowFlat', 'boltFlat']], ['accuracyPercent', 95, ['accuracyPercent']]],
  intelligence: [['magicPercent', 505, ['magicPercent', 'elementalPercent']]],
  scorn: [['afflictionDamagePercent', 120, ['statusDamagePercent', 'curseDamagePercent']], ['afflictionFlat', 15, ['statusFlat', 'curseFlat']], ['cursePotencyPercent', 75, ['cursePotencyPercent', 'statusDamagePercent']]],
};

// ARCANE CHARGE RUNS: Intelligence trades part of its percent for a flat Magic bonus,
// so the big, slow spells hit as hard per Energy as Strength and Dexterity attacks.
const arcaneTotals: Partial<Record<TraitId, readonly [StatKey, number, readonly StatKey[]][]>> = {
  intelligence: [['magicPercent', 400, ['magicPercent', 'elementalPercent']], ['magicFlat', 110, ['magicPercent', 'elementalPercent']]],
};

/** Keep Vigor's milestones, but shift HP from the junction and early path to deeper nodes. */
function rampedVigorHp(cap: number, base: readonly number[]): number[] {
  const initialHp = 5;
  const { left } = traitNodeArms('vigor');
  const weights = left.map((id, i) =>
    (base[id]! - base[id - 1]!) * (0.55 + 0.9 * i / (left.length - 1)));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const gains = Array<number>(TRAIT_CAP + 1).fill(0);
  gains[1] = initialHp;
  let distributed = 0;
  let seen = 0;
  left.forEach((id, i) => {
    seen += weights[i]!;
    const through = Math.round((cap - initialHp) * seen / totalWeight);
    gains[id] = through - distributed;
    distributed = through;
  });
  let cumulative = 0;
  return gains.map(gain => (cumulative += gain));
}

// EDGE ARMS: on these boards the damage percent stays with its own arm (Blunt left,
// Sharp right; Arrow left, Bolt right). Each node keeps the pooled board's increase.
// SPECIFIC ARMS ('all', Conquest v79): every pooled stat splits this way, on every damage
// trait, so each arm only raises its own side (Blunt/Sharp, Arrow/Bolt, Magic/Elemental,
// Status/Curse). Accuracy and Intelligence's flat Magic have no per-arm stat and stay shared.
const EDGE_ARM_STATS: ReadonlySet<StatKey> = new Set<StatKey>(['meleePercent', 'rangePercent']);
/** Which pooled stats split per arm: v76 boards split only the damage percents. */
export type ArmSplit = boolean | 'all';
/** The arm split a character or combatant was issued with. */
export const armSplitOf = (unit: { edgeArms?: true | undefined; specificArms?: true | undefined }): ArmSplit =>
  unit.specificArms ? 'all' : !!unit.edgeArms;
const kindOf = (stat: StatKey) => stat.endsWith('Flat') ? 'flat' : 'percent';
/** Split only into stats of the same kind: a flat bonus never turns into a percent. */
const splitsPerArm = (split: ArmSplit, stat: StatKey, sources: readonly StatKey[]): boolean =>
  sources.length > 1 && sources.every(source => kindOf(source) === kindOf(stat)) &&
  (split === 'all' || (split && EDGE_ARM_STATS.has(stat)));

/** Sums curves that land on the same stat (e.g. two pooled stats both feeding Status damage). */
const mergeCurves = (curves: [StatKey, number[]][]): [StatKey, number[]][] => {
  const merged = new Map<StatKey, number[]>();
  for (const [key, curve] of curves) {
    const prior = merged.get(key);
    merged.set(key, prior ? prior.map((value, rank) => value + curve[rank]!) : curve);
  }
  return [...merged];
};

const balancedCurves = new Map<string, [StatKey, number[]][]>();
/** Preserve each node's reward weight, but pool both arms into shared stats. */
function traitRewardCurves(trait: TraitId, legacyVigor: boolean, legacy: boolean, legacyRetainNodes: boolean, legacyEnduranceDraw: boolean, balanced: boolean, arcane: boolean, edgeArms: ArmSplit = false): [StatKey, number[]][] {
  const previous = trait === 'vigor' && !legacyVigor ? expandedVigorCurves(legacy) : rewardCurves(trait, legacy, legacyRetainNodes, legacyEnduranceDraw);
  const totals = balanced && !legacy && ((arcane && arcaneTotals[trait]) || balancedTotals[trait]);
  if (trait === 'endurance' && balanced && !legacy && edgeArms === 'all') {
    // The star opens the paths. Move its flat Guard to the first two
    // Guard nodes, leaving the cap and saved node IDs unchanged.
    const recipients = new Set(traitNodeArms(trait).left.slice(0, 2));
    return previous.map(([key, curve]) => {
      const amount = curve[1]! - curve[0]!;
      if (key !== 'shieldFlat' || amount !== recipients.size) return [key, curve];
      let restored = 0;
      return [key, curve.map((value, rank) => {
        if (recipients.has(rank)) restored += 1;
        return rank === 0 ? value : value - amount + restored;
      })];
    });
  }
  if (!totals) return previous;
  const cacheKey = trait + (arcane && arcaneTotals[trait] ? ':arcane' : '') + (edgeArms === 'all' ? ':specific' : edgeArms ? ':edge' : '');
  const cached = balancedCurves.get(cacheKey);
  if (cached) return cached;
  const newCurves: [StatKey, number[]][] = totals.flatMap(([stat, cap, sources]): [StatKey, number[]][] => {
    const sourced = previous.filter(([key]) => sources.includes(key));
    const weights = sourced.map(([, curve]) => curve);
    if (trait === 'vigor' && stat === 'maxHp') return [[stat, rampedVigorHp(cap, weights[0]!)]];
    const sum = (rank: number) => weights.reduce((total, curve) => total + curve[rank]! - curve[0]!, 0);
    const scale = (rise: (rank: number) => number) => Array.from({ length: TRAIT_CAP + 1 }, (_, rank) => Math.round(cap * rise(rank) / sum(TRAIT_CAP)));
    const pooled = scale(sum);
    if (!splitsPerArm(edgeArms, stat, sourced.map(([key]) => key))) return [[stat, pooled]];
    // Each node keeps exactly the pooled increase, but it only raises the stat it had on its
    // own arm. A node that had two sources credits the first one only, so nothing doubles.
    const ownerOf = (rank: number) => sourced.findIndex(([, curve]) => rank > 0 && curve[rank] !== curve[rank - 1]);
    return sourced.map(([key], index) => {
      let total = 0;
      return [key, pooled.map((value, rank) => (total += ownerOf(rank) === index ? value - pooled[rank - 1]! : 0))];
    });
  });
  const result = mergeCurves(newCurves).map(([key, curve]): [StatKey, number[]] => {
    if (edgeArms !== 'all') return [key, curve];
    // These starting stars open both paths; their bonus goes to regular
    // nodes that already grant the same stat on the matching branch.
    const arm = (trait === 'strength' && key === 'sharpFlat') ||
      (trait === 'scorn' && key === 'curseDamagePercent') ? 'right' :
      (trait === 'intelligence' && (key === 'magicPercent' || key === 'magicFlat')) ||
      (trait === 'vigor' && key === 'maxHp') ? 'left' : undefined;
    const amount = curve[1]! - curve[0]!;
    if (!arm || amount <= 0) return [key, curve];
    const eligible = traitNodeArms(trait)[arm]
      .filter(id => traitNodeWeight(trait, id) === 1 && curve[id]! > curve[id - 1]!);
    // Spread Vigor's points across the whole HP path instead of frontloading them.
    const recipients = trait === 'vigor' && amount > 1 && eligible.length >= amount
      ? Array.from({ length: amount }, (_, i) => eligible[Math.round(i * (eligible.length - 1) / (amount - 1))]!)
      : eligible.slice(0, amount);
    if (!recipients.length) return [key, curve];
    const payouts = new Map(recipients.sort((a, b) => a - b).map((id, i) => [
      id, Math.floor(amount / recipients.length) + (i < amount % recipients.length ? 1 : 0),
    ]));
    let shifted = 0;
    return [key, curve.map((value, rank) => {
      shifted += payouts.get(rank) ?? 0;
      return rank === 0 ? value : value - amount + shifted;
    })];
  });
  if (trait === 'intelligence' && edgeArms === 'all' && arcane) {
    const { left, right } = traitNodeArms('intelligence');
    const milestone = (id: number) => (traitNodeWeight('intelligence', id) ?? 0) > 1;
    // Every segment keeps the same totals, but its milestone and ordinary
    // nodes pay different stats. The star remains an unlock with no payout.
    const separateRewards = (key: StatKey, path: readonly number[], atMilestone: boolean) => {
      const entry = result.find(([stat]) => stat === key);
      if (!entry) return;
      const curve = entry[1];
      const payouts = new Map<number, number>();
      const segment: number[] = [];
      for (const id of path) {
        segment.push(id);
        if (!milestone(id)) continue;
        const destinations = segment.filter(node => milestone(node) === atMilestone);
        const total = segment.reduce((sum, node) => sum + curve[node]! - curve[node - 1]!, 0);
        destinations.forEach((node, i) => payouts.set(node,
          Math.round(total * (i + 1) / destinations.length) - Math.round(total * i / destinations.length)));
        segment.length = 0;
      }
      let total = 0;
      entry[1] = curve.map((_, id) => (total += payouts.get(id) ?? 0));
    };
    const flat = result.find(([stat]) => stat === 'magicFlat');
    if (flat) {
      const elementalNodes = new Set(right);
      const original = flat[1];
      let magic = 0;
      let stacks = 0;
      flat[1] = original.map((value, id) => (magic += id > 0 && !elementalNodes.has(id) ? value - original[id - 1]! : 0));
      result.push(['elementalStackBonus', original.map((_, id) =>
        (stacks += elementalNodes.has(id) && milestone(id) ? 1 : 0))]);
    }
    separateRewards('magicFlat', left, true);
    separateRewards('magicPercent', left, false);
    separateRewards('elementalPercent', right, false);
  }
  balancedCurves.set(cacheKey, result);
  return result;
}

/** Already issued runs keep their existing HP cap. */
export const playerHpCap = (legacyVigor?: boolean, balanced?: boolean) => balanced ? PLAYER_MAX_HP + 260 : legacyVigor ? LEGACY_PLAYER_HP_CAP : PLAYER_HP_CAP;

/** What one board node grants under the arm reward pattern. */
export function traitNodeGains(trait: TraitId, node: number, legacyVigor = false, legacy = false, legacyRetainNodes = false, legacyEnduranceDraw = false, balanced = false, arcane = false, edgeArms: ArmSplit = false): NodeGain {
  return nodeGainsFrom(traitRewardCurves(trait, legacyVigor, legacy, legacyRetainNodes, legacyEnduranceDraw, balanced, arcane, edgeArms), node);
}

export function enduranceHandReward(rank = 0, nodes?: readonly number[], legacy = false, legacyRetainNodes = false, legacyEnduranceDraw = false): number {
  if ((!nodes?.length && !rank) || legacy || legacyRetainNodes) return 0;
  const curve = rewardCurves('endurance', false, false, legacyEnduranceDraw).find(([key]) => key === (legacyEnduranceDraw ? 'cardsPerTurn' : 'handSize'))![1];
  return nodes ? nodes.reduce((total, id) => total + curve[id]! - curve[id - 1]!, 0) : curve[rank]!;
}

/** The pattern weight of a node (1, 5 or 10); the junction has none. */
export function traitNodeWeight(trait: TraitId, node: number, legacy = false): number | undefined {
  for (const arm of Object.values(traitNodeArms(trait, legacy))) {
    const position = arm.indexOf(node);
    if (position >= 0) return armRewardWeight(position, arm.length);
  }
  return undefined;
}

/** Keep hybrid prefixes, then allocate distinct nodes matching the old preferred stats. */
export function migratePathNodes(trait: TraitId, allocation: PathRanks, legacy = false): number[] {
  const selected = new Set(prefixes[allocation.hybrid]);
  const categories = nodeIds.map(node => {
    const curves = baseCurvesFor(trait, legacy);
    const group = curves.findIndex(([, curve]) => curve[node]! > curve[node - 1]!);
    return { node, side: group < 0 ? undefined : group === 0 ? 'left' : 'right' };
  });
  for (const side of ['left', 'right'] as const) {
    const preferred = categories.filter(entry => entry.side === side && !selected.has(entry.node));
    for (const { node } of preferred.slice(0, allocation[side])) selected.add(node);
  }
  const count = allocation.left + allocation.hybrid + allocation.right;
  for (const { node } of [...categories.filter(entry => entry.side), ...categories]) {
    if (selected.size >= count) break;
    selected.add(node);
  }
  return [...selected].sort((a, b) => a - b);
}

/** Convert a percent-based heal to HP before healing modifiers. */
export function healEffectBase(effect: { amount: number; percentMaxHp?: true }, maxHp = PLAYER_MAX_HP): number {
  return effect.percentMaxHp ? Math.round(maxHp * effect.amount / 100) : effect.amount;
}

export function healingAmount(
  base: number,
  owner?: TraitBoardRules & { traits?: Traits; traitNodes?: TraitNodes; skillPicks?: readonly SkillPick[]; borrowedStats?: BorrowedStats; equipment?: Equipment; storyCurioFight?: StoryCurioFight; storyCurioRelics?: readonly StoryCurioRelicId[] | undefined; combatHealingScope?: true }
) {
  // MENDER (skill tree) adds its percent on top of the traits' healing.
  const skillPercent = Math.round(healingSkillBonusOf(owner?.skillPicks) * 100);
  const traitPercent = owner?.traits || owner?.equipment
    ? buildStats(owner).healingPercent
    : 0;
  const reduction = equipmentValue(owner?.equipment, 'healingReductionPercent');
  const ordinary = base * Math.max(0, 100 + traitPercent + skillPercent + (owner?.borrowedStats?.healingPercent ?? 0)) * Math.max(0, 100 - reduction) / 10_000;
  const timed = scaleStoryCurioAmount(ordinary, storyCurioModifierPercent(owner?.storyCurioFight, 'healingReceived'));
  const relicReduction = storyCurioRelicHealingReduction(owner?.storyCurioRelics);
  const combatReduction = owner?.combatHealingScope ? equipmentValue(owner.equipment, 'combatHealingReductionPercent') : 0;
  const afterRelic = relicReduction ? timed * (100 - relicReduction) / 100 : timed;
  return Math.floor(combatReduction ? afterRelic * Math.max(0, 100 - combatReduction) / 100 : afterRelic);
}

/** Merge run-scoped adjustments on top of equipment and trait values. */
export function withBorrowedStats(stats: ReturnType<typeof characterBonuses>, bonuses?: BorrowedStats) {
  if (!bonuses) return { ...stats, retainEnergy: Math.max(0, stats.retainEnergy) };
  for (const key of Object.keys(bonuses)) {
    if (!isBorrowedStat(key, bonuses) || key === 'shieldPercent' || key === 'bleedDamagePercent' || key === 'rushPerTurn' || key === 'movementToll') continue; // Applied only by their individual resolvers.
    const bonus = bonuses[key] ?? 0;
    stats[key] += bonus;
  }
  stats.retainEnergy = Math.max(0, stats.retainEnergy);
  stats.maxEnergy = Math.max(stats.startingEnergy, stats.maxEnergy);
  return stats;
}

/** Obtains typed keys from the stat adjustment record. */
function isBorrowedStat(key: string, bonuses: BorrowedStats): key is keyof BorrowedStats {
  return Object.hasOwn(bonuses, key);
}

/** Effective Scorn ranks only. Purchased trait nodes/points are never changed. */
export const effectiveRunScornRank = (rank: number, bonus: number): number => Math.min(TRAIT_CAP, rank + Math.max(0, bonus));

export function characterBonuses(traits: Partial<Traits> = {}, equipment?: Equipment, nodes?: TraitNodes, legacyVigor = false, legacy = false, legacyEnergyAccuracy = false, runScornRanks = 0, legacyBaseDraw = false, legacyRetainNodes = false, legacyEnduranceDraw = false, balanced = false, arcane = false, edgeArms: ArmSplit = false) {
  const stats = { ...baseStats, cardsPerTurn: legacyBaseDraw ? LEGACY_CARDS_PER_TURN : baseStats.cardsPerTurn, maxEnergy: legacyEnergyAccuracy ? 10 : baseStats.maxEnergy };
  for (const trait of TRAITS) {
    const selected = nodes?.[trait];
    for (const [key, curve] of traitRewardCurves(trait, legacyVigor, legacy, legacyRetainNodes, legacyEnduranceDraw, balanced, arcane, edgeArms)) {
      const rank = traits[trait] ?? 0;
      const granted = selected
        ? selected.reduce((total, id) => total + curve[id]! - curve[id - 1]!, 0)
        : curve[rank]!;
      // Retain the actual path awards. Temporary ranks add the native curve's marginal span only.
      const effective = trait === 'scorn' ? effectiveRunScornRank(rank, runScornRanks) : rank;
      stats[key] += granted + (effective === rank ? 0 : Math.max(0, Math.min(curve[effective]! - curve[rank]!, curve[TRAIT_CAP]! - granted)));
    }
  }
  if (equipment?.rings.includes('iron-ring')) stats.retainEnergy += IRON_RING_RESERVE;
  const amulet = shopAmuletBonus(equipment?.amulet);
  if (amulet) {
    stats.cardsPerTurn += amulet.draw;
    stats.retainEnergy += amulet.reserve;
  }
  stats.maxHp += equipmentValue(equipment, 'maxHp');
  stats.startingEnergy = Math.max(0, stats.startingEnergy - equipmentValue(equipment, 'echoFirst'));
  for (const key of ['shieldPercent','meleePercent','meleeFlat','rangePercent','rangeFlat','accuracyPercent','magicPercent','magicFlat','afflictionFlat','afflictionDamagePercent','shieldFlat','healingPercent','startingEnergy','retainEnergy','cardsPerTurn','maxEnergy'] as const) stats[key] += equipmentValue(equipment, key);
  stats.retainEnergy -= equipmentValue(equipment, 'reserveReduction');
  stats.cardsPerTurn = Math.max(0, stats.cardsPerTurn - bossPassiveTrade(equipment, 'drawPerTurn'));
  return stats;
}

// --- TRAIT BOARD RULES (ONE SOURCE OF TRUTH) ---
// Every number a trait node grants depends on these issue flags. Read stats through
// buildStats / buildNodeGains so the Traits screen, the Player stats panel, node tooltips
// and combat all pass the same flags (they used to pass different subsets by hand).
export type TraitBoardRules = {
  legacyVigor?: true | undefined; legacyTraitLayout?: true | undefined; legacyRetainNodes?: true | undefined; legacyEnduranceDraw?: true | undefined;
  balancedTraitBoard?: true | undefined; arcaneCharge?: true | undefined; edgeArms?: true | undefined; specificArms?: true | undefined;
  legacyEnergyAccuracy?: true | undefined; legacyBaseDraw?: true | undefined; storyCurioScornRanks?: number | undefined;
};
/** A character or combatant: its trait picks, gear and board rules. */
export type TraitBuild = TraitBoardRules & { traits?: Partial<Traits> | undefined; traitNodes?: TraitNodes | undefined; equipment?: Equipment | undefined };

/** The board new Story runs, the Daily Run and the profile all use (Conquest v79+). */
export const CURRENT_TRAIT_BOARD = { balancedTraitBoard: true, arcaneCharge: true, edgeArms: true, specificArms: true } as const;
const OLD_BOARD_FLAGS = ['legacyVigor', 'legacyTraitLayout', 'legacyRetainNodes', 'legacyEnduranceDraw'] as const;

/** Move a character onto the current board; only issued runs keep their older board. */
export function withCurrentTraitBoard(character: CharacterState): CharacterState {
  const next: CharacterState = { ...character, ...CURRENT_TRAIT_BOARD };
  for (const flag of OLD_BOARD_FLAGS) delete next[flag];
  return next;
}

/** Trait and gear stats of a character or combatant, under its own board rules. */
export const buildStats = (build: TraitBuild) =>
  characterBonuses(build.traits, build.equipment, build.traitNodes, !!build.legacyVigor, !!build.legacyTraitLayout, !!build.legacyEnergyAccuracy,
    build.storyCurioScornRanks ?? 0, !!build.legacyBaseDraw, !!build.legacyRetainNodes, !!build.legacyEnduranceDraw, !!build.balancedTraitBoard, !!build.arcaneCharge, armSplitOf(build));

/** What one board node grants this character, under its own board rules. */
export const buildNodeGains = (build: TraitBoardRules, trait: TraitId, node: number): NodeGain =>
  traitNodeGains(trait, node, !!build.legacyVigor, !!build.legacyTraitLayout, !!build.legacyRetainNodes, !!build.legacyEnduranceDraw, !!build.balancedTraitBoard, !!build.arcaneCharge, armSplitOf(build));

/** Trait HP only (no gear), for crediting Vigor gains and losses. */
const traitMaxHp = (character: CharacterState, traits: Partial<Traits> | undefined, traitNodes?: TraitNodes) =>
  buildStats({ ...character, traits, traitNodes, equipment: undefined }).maxHp;

// --- GEAR MAX HP PERCENT ---
/** Net percent of max HP that worn gear takes away: boss trades cost HP, Vital Boon gear (maxHpPercentBonus) adds it back as a negative trade. */
export const gearMaxHpTradePercent = (equipment: Equipment | undefined): number =>
  bossPassiveTrade(equipment, 'maxHpPercent') - equipmentValue(equipment, 'maxHpPercentBonus');

/** Only newly reached Vigor ranks grant HP, so refunds cannot be cycled for healing. */
export const scaleRunMaxHp = (maxHp: number, percent = 0): number => Math.floor(maxHp * (100 + percent) / 100);
// Inverse of the integer bonus, for rebasing old effective caps without counting the event twice.
export const unscaleRunMaxHp = (maxHp: number, percent = 0): number => Math.ceil(maxHp * 100 / (100 + percent));

export const traitHealth = (
  hp: number, maxHp: number, oldTraits: Partial<Traits> | undefined,
  character: CharacterState, creditedVigor = oldTraits?.vigor ?? 0,
  baseHp?: number, oldNodes?: TraitNodes, creditedHpBonus?: number, borrowedHp = 0, equipmentHpCredit = 0, previousEquipmentHp = 0, previousBossHpPercent = 0, runMaxHpPercent = 0, runMaxHpLost = 0,
) => {
  const oldHp = traitMaxHp(character, oldTraits, oldNodes);
  const base = baseHp ?? Math.round(unscaleRunMaxHp(maxHp, runMaxHpPercent) * 100 / (100 - previousBossHpPercent)) - borrowedHp - oldHp - previousEquipmentHp + PLAYER_MAX_HP;
  const equipmentHp = equipmentValue(character.equipment, 'maxHp');
  const normalMax = Math.min(playerHpCap(character.legacyVigor, character.balancedTraitBoard), base +
    traitMaxHp(character, character.traits, character.traitNodes) - PLAYER_MAX_HP) + borrowedHp + equipmentHp;
  const credited = Math.min(playerHpCap(character.legacyVigor, character.balancedTraitBoard), base + (creditedHpBonus ?? Math.max(oldHp, traitMaxHp(character, { vigor: creditedVigor }))) - PLAYER_MAX_HP) + borrowedHp + equipmentHpCredit;
  const rate = 100 - gearMaxHpTradePercent(character.equipment);
  const nextMax = Math.max(1, scaleRunMaxHp(Math.max(1, Math.floor(normalMax * rate / 100)), runMaxHpPercent) - runMaxHpLost);
  return { maxHp: nextMax, hp: hp <= 0 ? 0 : Math.min(nextMax, hp + Math.max(0, normalMax - credited)) };
};

/** Apply live trait and resource limits without refilling energy. */
export const syncCharacterCombat = (
  combat: CombatState, character: CharacterState, creditedVigor = combat.player.traits?.vigor ?? 0, baseHp?: number, creditedHpBonus?: number, borrowedHp = 0, runMaxHpPercent = 0, runMaxHpLost = 0
): CombatState => {
  const { maxEnergy, retainEnergy } = withBorrowedStats(buildStats({ ...combat.player, traits: character.traits, traitNodes: character.traitNodes, equipment: character.equipment, legacyVigor: character.legacyVigor }), combat.player.borrowedStats);
  const player = { ...combat.player, highestEquipmentHpBonus: character.highestEquipmentHpBonus ?? 0, traits: character.traits, equipment: character.equipment };
  if (character.traitNodes) player.traitNodes = character.traitNodes;
  else delete player.traitNodes;
  return { ...combat, energy: Math.min(combat.energy, maxEnergy), reserve: Math.min(combat.reserve, retainEnergy),
    player: { ...player,
      ...traitHealth(combat.player.hp, combat.player.maxHp, combat.player.traits, character, creditedVigor, baseHp, combat.player.traitNodes, creditedHpBonus, borrowedHp, combat.player.highestEquipmentHpBonus ?? equipmentValue(combat.player.equipment, 'maxHp'), equipmentValue(combat.player.equipment, 'maxHp'), gearMaxHpTradePercent(combat.player.equipment), runMaxHpPercent, runMaxHpLost) } };
};
