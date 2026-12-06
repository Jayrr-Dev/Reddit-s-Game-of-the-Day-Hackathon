import { HELL_RETURN_CONQUEST_VERSION } from './conquestAreas.ts';
import { albumIsFull, type CarryCard } from './carryCards.ts';
import { isCardId, isCardInPlay, type CardId } from './cards.ts';
import { starterNames, starterPool } from './starters.ts';
import { getHero } from './heroes.ts';
import type { ShopWallet } from './ringShop.ts';
import { hashSeed, nextInt, pickDistinct } from './rng.ts';
import { isRunOnlyGiftCopy, type RunState } from './run.ts';

const CHANCES = [100, 60, 40, 25, 15, 10, 5] as const;
export const BOSS_RECOVERY_SIZE = 5;
const RECOVERY_STARTERS = new Set(starterNames.flatMap(starterPool));
export const isBossRecoveryRunId = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(id);

export type BossRecoveryOffer = { runId: string; cards: CardId[] };
type RecoveryRecord = { cards: CardId[]; selection?: CardId | null };
export type BossRecoveryHistory = Record<string, RecoveryRecord>;
export const bossRecoveryRequest = (input: unknown) => {
  if (!input || typeof input !== 'object' || !('runId' in input) || !isBossRecoveryRunId(input.runId) ||
    !('cardId' in input) || !(input.cardId === null || isCardId(input.cardId))) return;
  return { runId: input.runId, cardId: input.cardId };
};

export function readBossRecovery(value: unknown): BossRecoveryHistory {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid boss recovery history');
  const entries: BossRecoveryHistory = {};
  for (const [id, record] of Object.entries(value)) {
    if (!isBossRecoveryRunId(id) || !record || typeof record !== 'object' || !Array.isArray(record.cards) ||
      record.cards.length > BOSS_RECOVERY_SIZE || !record.cards.every(isCardId) ||
      new Set(record.cards).size !== record.cards.length ||
      (record.selection !== undefined && record.selection !== null && !record.cards.includes(record.selection)))
      throw new Error('Invalid boss recovery receipt');
    entries[id] = { cards: record.cards, ...(record.selection !== undefined && { selection: record.selection }) };
  }
  return entries;
}

/** Recover a surviving acquired card after beating any Story boss and then dying in combat. */
export function bossRecoveryDeck(run: RunState): readonly CardId[] | undefined {
  if (run.phase.kind !== 'fallen') return;
  const field = run.phase.battlefield;
  if (!field || field.combat.player.hp > 0) return;
  if ((run.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION) {
    if (!run.wonRecoveryBoss) return;
    const cards = run.deck.filter((card, index) => !RECOVERY_STARTERS.has(card) &&
      !field.combat.copies?.destroyed.includes(index) && !isRunOnlyGiftCopy(run, index));
    return cards.length ? cards : undefined;
  }
  const areaBattle = run.area?.battles[run.area.battle];
  if (areaBattle ? areaBattle.finish === 'elite' : field.stop.kind !== 'champion') return;
  if (field.combat.heroes.some(hero => hero.hp > 0 && getHero(hero.heroId).tier === 'boss'))
    return run.deck.filter((_, index) => !field.combat.copies?.destroyed.includes(index) && !isRunOnlyGiftCopy(run, index));
}

export function prepareBossRecovery(wallet: ShopWallet, runId: string, deck: readonly CardId[], entropy: string, guaranteed = false) {
  const owned = (id: CardId) => albumIsFull(wallet.carry, id);
  const saved = wallet.bossRecovery?.[runId];
  if (saved) {
    const cards = saved.cards.filter(id => !owned(id));
    return { offer: cards.length && saved.selection === undefined ? { runId, cards } : undefined };
  }
  const eligible = [...new Set(deck)].filter(id => isCardInPlay(id) && !owned(id));
  if (!eligible.length) return {};
  const previous = Object.keys(wallet.bossRecovery ?? {}).length;
  const chance = CHANCES[Math.min(previous, CHANCES.length - 1)]!;
  const [roll, rng] = nextInt(hashSeed('boss-recovery:' + entropy + ':' + runId), 100);
  const cards = (guaranteed || roll < chance) ? pickDistinct(rng, eligible, BOSS_RECOVERY_SIZE)[0] : [];
  const next: ShopWallet = { ...wallet, bossRecovery: { ...wallet.bossRecovery, [runId]: { cards } } };
  return { next, offer: cards.length ? { runId, cards } : undefined };
}

export function selectBossRecovery(wallet: ShopWallet, runId: string, cardId: CardId | null) {
  const offer = wallet.bossRecovery?.[runId];
  if (!offer?.cards.length || (cardId !== null && !offer.cards.includes(cardId))) return;
  if (offer.selection !== undefined) return offer.selection === cardId ? { cardId } : undefined;
  const id = 'boss-recovery:' + runId;
  if (cardId !== null && (albumIsFull(wallet.carry, cardId) ||
    wallet.carry?.[id] || Object.hasOwn(wallet.unreadCarry ?? {}, id))) return;
  const card: CarryCard | undefined = cardId === null ? undefined : { id, cardId, source: 'ferryman' };
  const next: ShopWallet = {
    ...wallet,
    bossRecovery: { ...wallet.bossRecovery, [runId]: { ...offer, selection: cardId } },
    ...(card && { carry: { ...wallet.carry, [id]: card } }),
  };
  return { cardId, next };
}
