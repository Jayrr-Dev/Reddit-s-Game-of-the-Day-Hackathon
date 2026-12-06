import { isCardId, type CardId } from './cards.ts';
import { RESPEC_ITEM } from './items.ts';
import { LEVEL_CAP } from './character.ts';
import { worldCurseAt, worldCurseFor, worldCurseRules, type WorldCurseId } from './worldCurses.ts';

// --- PANDORA OUTCOMES ---
export const PANDORA_DUPLICATE_GOLD = { Common: 35, Uncommon: 65, Rare: 110, Epic: 175, Legendary: 275 } as const;
export type PandoraDuplicateRarity = keyof typeof PANDORA_DUPLICATE_GOLD;
export const PANDORA_RUN_EFFECTS = ['lasting-vigor', 'brittle-blood', 'half-life', 'half-life-double-gold', 'relic-fever', 'gilded-shackles', 'reckless-opening'] as const;
type LegacyPandoraRunEffect = (typeof PANDORA_RUN_EFFECTS)[number];
export type PandoraRunEffect = LegacyPandoraRunEffect | WorldCurseId;
export type PandoraEvent =
  | { kind: 'gold'; change: number; duplicateRarity?: PandoraDuplicateRarity; rewardLevel?: number }
  | { kind: 'card'; cardId: CardId }
  | { kind: 'world'; item: typeof RESPEC_ITEM }
  | { kind: 'run'; effect: PandoraRunEffect; runId?: string; claimed?: boolean };

export const PANDORA_TOME_CHANCE = 5;
export const PANDORA_MAX_HP_GAIN = 12;
export const PANDORA_MAX_HP_LOSS = 10;
export const PANDORA_CURSE_BOUNTY = 160;
export const PANDORA_GOLD_REWARD = 180;
export const PANDORA_GOLD_LOSS_CAP = 60;
export const PANDORA_CURSE_POOL_CHANCE = 15;
export const PANDORA_BLESSING_POOL_CHANCE = 15;
export const PANDORA_EVENT_CHANCE = PANDORA_CURSE_POOL_CHANCE + PANDORA_BLESSING_POOL_CHANCE;
// Two tickets per percentage point allow an even split of the 15% Blessing Pool.
export const PANDORA_EVENT_TICKETS = 2 * PANDORA_EVENT_CHANCE;
const PANDORA_GOLD_PERCENT_PER_LEVEL = 2;

/** Positive Gold outcomes keep their flat base and earn 2% of it per level above one. */
export function pandoraGoldBreakdown(level: number, duplicateRarity?: PandoraDuplicateRarity) {
  const base = duplicateRarity ? PANDORA_DUPLICATE_GOLD[duplicateRarity] : PANDORA_GOLD_REWARD;
  const percent = (level - 1) * PANDORA_GOLD_PERCENT_PER_LEVEL;
  const bonus = Math.floor(base * percent / 100);
  return { base, percent, bonus, total: base + bonus };
}

export function pandoraGoldReward(level = 1, duplicateRarity?: PandoraDuplicateRarity): Extract<PandoraEvent, { kind: 'gold' }> {
  return {
    kind: 'gold', change: pandoraGoldBreakdown(level, duplicateRarity).total,
    ...(level > 1 && { rewardLevel: level }), ...(duplicateRarity && { duplicateRarity }),
  };
}

export type PandoraTrade = { bossDropPoints?: number; enemyAttackPercent?: number; battleGoldPercent?: number; noReserve?: true; openingEnergy?: number; openingDraw?: number };
const PANDORA_TRADES: Partial<Record<PandoraRunEffect, PandoraTrade>> = {
  'relic-fever': { bossDropPoints: 15, enemyAttackPercent: 20 },
  'gilded-shackles': { battleGoldPercent: 50, noReserve: true },
  'reckless-opening': { openingEnergy: 2, openingDraw: -1 },
};
const NO_TRADE: PandoraTrade = {};
export const pandoraTrade = (effect?: PandoraRunEffect): PandoraTrade => worldCurseRules(effect) ?? (effect && PANDORA_TRADES[effect]) ?? NO_TRADE;

export const PANDORA_RUN_COPY = {
  'lasting-vigor': { title: 'Borrowed Vitality', detail: 'Start your next conquest with +12 max HP.' },
  'brittle-blood': { title: 'Withered Blood', detail: 'Start your next conquest with 10 less max HP.' },
  'half-life': { title: 'The Toll of Half-Life', detail: 'Start your next conquest at half HP. Clear your first battle to earn 160 Gold.' },
  'half-life-double-gold': { title: 'The Toll of Half-Life', detail: 'Start your next conquest at half HP. Earn double Gold from every battle you win.' },
  'relic-fever': { title: 'Relic Fever', detail: 'Boss relic drop chance increases by 15 percentage points. Enemy attacks deal 20% more damage.' },
  'gilded-shackles': { title: 'Gilded Shackles', detail: 'Earn 50% more Gold from battle victories. You cannot reserve Energy between turns.' },
  'reckless-opening': { title: 'Reckless Opening', detail: 'Start each battle with 2 extra Energy. Draw 1 fewer card on the opening turn.' },
} as const satisfies Record<LegacyPandoraRunEffect, { title: string; detail: string }>;

export function pandoraRunCopy(effect: PandoraRunEffect): { title: string; detail: string } {
  const world = worldCurseFor(effect);
  return world ? {
    title: world.name,
    detail: [...world.benefits.map(text => '+' + text), ...world.drawbacks.map(text => '−' + text)].join(' · '),
  } : PANDORA_RUN_COPY[effect as LegacyPandoraRunEffect];
}

/** Parse a trusted run modifier from a stored baseline. */
export const isPandoraRunEffect = (value: unknown): value is PandoraRunEffect =>
  PANDORA_RUN_EFFECTS.some(effect => effect === value) || worldCurseFor(value) !== undefined;

/** Read an outcome stored alongside the box's receipt. */
export function readPandoraEvent(value: unknown): PandoraEvent {
  if (!value || typeof value !== 'object' || !('kind' in value)) throw new Error('Invalid Pandora event');
  if (value.kind === 'world' && 'item' in value && value.item === RESPEC_ITEM) return { kind: 'world', item: RESPEC_ITEM };
  if (value.kind === 'card' && 'cardId' in value && isCardId(value.cardId)) return { kind: 'card', cardId: value.cardId };
  if (value.kind === 'gold' && 'change' in value && typeof value.change === 'number' && Number.isSafeInteger(value.change)) {
    const rarity = 'duplicateRarity' in value ? value.duplicateRarity : undefined;
    const duplicateRarity = (Object.keys(PANDORA_DUPLICATE_GOLD) as PandoraDuplicateRarity[]).find(key => key === rarity);
    if (rarity !== undefined && !duplicateRarity) throw new Error('Invalid Pandora duplicate payout');
    const level = 'rewardLevel' in value ? value.rewardLevel : 1;
    if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > LEVEL_CAP)
      throw new Error('Invalid Pandora reward level');
    const reward = pandoraGoldReward(level, duplicateRarity);
    if (reward.change === value.change) return reward;
    if (!('rewardLevel' in value) && !duplicateRarity && value.change <= 0 && value.change >= -PANDORA_GOLD_LOSS_CAP)
      return { kind: 'gold', change: value.change };
    throw new Error('Invalid Pandora Gold payout');
  }
  if (value.kind !== 'run' || !('effect' in value) || !isPandoraRunEffect(value.effect))
    throw new Error('Invalid Pandora event');
  const runId = 'runId' in value ? value.runId : undefined;
  const claimed = 'claimed' in value ? value.claimed : undefined;
  if ((runId !== undefined && (typeof runId !== 'string' || !/^[a-f0-9-]{36}$/.test(runId))) ||
    (claimed !== undefined && (claimed !== true || value.effect !== 'half-life' || runId === undefined)))
    throw new Error('Invalid Pandora run event');
  return { kind: 'run', effect: value.effect, ...(runId && { runId }), ...(claimed && { claimed }) };
}

/** Split the non-card, non-jewelry outcomes into the Curse and Blessing pools. */
export function drawPandoraEvent(roll: number, balanceAfterPrice: number, level = 1, worldRoll?: { pool: number; family: number; slot: number }): PandoraEvent {
  const curseLimit = 2 * PANDORA_CURSE_POOL_CHANCE;
  const curseStep = curseLimit / 3;
  if (roll < curseStep) return pandoraGoldReward(level);
  if (roll < 2 * curseStep) return { kind: 'gold', change: -Math.min(PANDORA_GOLD_LOSS_CAP, balanceAfterPrice) };
  if (roll < curseLimit) {
    if (worldRoll?.pool === 0) return { kind: 'run', effect: worldCurseAt(worldRoll.family, worldRoll.slot) };
    const slot = roll - 2 * curseStep;
    const effect = slot < 3 ? 'brittle-blood' : slot < 6 ? 'relic-fever' : slot < 8 ? 'gilded-shackles' : 'reckless-opening';
    return { kind: 'run', effect };
  }
  return { kind: 'run', effect: roll < (curseLimit + PANDORA_EVENT_TICKETS) / 2 ? 'lasting-vigor' : 'half-life-double-gold' };
}
