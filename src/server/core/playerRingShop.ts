import { appendCarriedCards, availableCarryCards, changeAlbum, isTestCarryCardId, shopStockKey, type AlbumAction } from '../../shared/game/carryCards';
import type { CardId } from '../../shared/game/cards';
import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { progressionFromWins } from '../../shared/game/character';
import { bonusXpFromVictoryScore, goldFromVictoryScore } from '../../shared/game/gold';
import { prepareBossRecovery, selectBossRecovery } from '../../shared/game/bossRecovery';
import { ADMIN_SHOP_GOLD, allShopJewelryOwned, assignPandoraEffect, claimPandoraBounty, pandoraStock, pendingPandoraEffect, shopGoldBalance, quoteShopPurchase, recoverCardFromHell, selectCarryCards, readShopWallet, shopCarryUnavailable, shopRingIds, type ShopWallet, type ShopOfferId } from '../../shared/game/ringShop';
import type { RingShopResponse, RunProfile } from '../../shared/types/api';
import { redisKeys } from './redisKeys';
import { getDailyKey } from '../../shared/utils/dailyKey';

/** A player's shop changes every UTC hour or on each distinct qualifying run. */
export async function currentShopStock(id: string): Promise<string> {
  const [count, premium] = await Promise.all([redis.zCard(redisKeys.shopBossClears(id)), redis.get(redisKeys.premiumShopRefresh(id))]);
  const normal = shopStockKey(new Date(), count);
  return premium === normal ? normal + 'p' : normal;
}

export async function recordShopBossClear(id: string, runId: string) {
  await redis.zAdd(redisKeys.shopBossClears(id), { member: runId, score: 0 });
}

/** Grant the existing admin allowance once; only the authenticated shop route can call this. */
export async function grantAdminShopGold(id: string) {
  await redis.set(redisKeys.adminShopGold(id), String(ADMIN_SHOP_GOLD), { nx: true });
}

async function earnings(id: string) {
  const [rows, grant] = await Promise.all([
    redis.zRange(redisKeys.victories(id), 0, -1, { by: 'rank' }),
    redis.get(redisKeys.adminShopGold(id)),
  ]);
  const allowance = Number(grant ?? 0);
  return { wins: rows.length, earned: rows.reduce((sum, { score }) => sum + goldFromVictoryScore(score),
    Number.isSafeInteger(allowance) && allowance > 0 ? allowance : 0),
    bonusXp: rows.reduce((sum, { score }) => sum + bonusXpFromVictoryScore(score), 0) };
}

/** Fix the migration point at the first read, preserving the old level and XP bar. */
async function readLevelCurveStart(id: string, wins: number): Promise<number> {
  const key = redisKeys.levelCurveStartWins(id);
  let baseline = await redis.get(key);
  if (baseline == null) {
    await redis.set(key, String(wins), { nx: true });
    baseline = await redis.get(key);
  }
  return baseline == null ? wins : Number(baseline);
}

export async function readPlayerProgress(id: string) {
  const [{ wins, earned, bonusXp }, raw, claimDay] = await Promise.all([
    earnings(id), redis.get(redisKeys.ringPurchases(id)), redis.get(redisKeys.pandoraDailyClaim(id)),
  ]);
  const wallet = readShopWallet(raw);
  const today = getDailyKey();
  const nextEffect = pendingPandoraEffect(wallet);
  const xpStartWins = await readLevelCurveStart(id, wins);
  return { ...(nextEffect && { nextEffect }), ...(claimDay !== today && { pandoraFreeDay: today }), wins, xpStartWins, bonusXp, gold: shopGoldBalance(earned, wallet), shopRings: shopRingIds(Object.keys(wallet.items)), carryCards: availableCarryCards(wallet.carry) };
}

function response(offerDay: string, earned: number, wallet: ShopWallet, claimDay?: string): RingShopResponse {
  const nextEffect = pendingPandoraEffect(wallet);
  const { offers, opened } = pandoraStock(offerDay, wallet, false, claimDay);
  const card = offers.find(offer => offer.slot === 'card');
  return {
    ...(nextEffect && { nextEffect }),
    offerDay, gold: shopGoldBalance(earned, wallet), owned: shopRingIds(Object.keys(wallet.items)),
    offers, opened, collectedAll: allShopJewelryOwned(wallet.items),
    carryCards: availableCarryCards(wallet.carry), imbueBought: shopCarryUnavailable(wallet, offerDay, card?.cardId),
  };
}

export async function getRingShop(id: string, day: string): Promise<RingShopResponse> {
  const [{ earned }, raw, claimDay] = await Promise.all([earnings(id), redis.get(redisKeys.ringPurchases(id)), redis.get(redisKeys.pandoraDailyClaim(id))]);
  return response(day, earned, readShopWallet(raw), claimDay);
}

const testExpiry = () => new Date(Date.now() + 60 * 60 * 1000);
/** Checkout always writes the account wallet and serializes its receipts with the Gold debit. */
export async function buyRing(id: string, offerDay: string, ringId: ShopOfferId, expectedFree = false) {
  const key = redisKeys.ringPurchases(id);
  const claimKey = redisKeys.pandoraDailyClaim(id);
  const readCheckout = async () => getRingShop(id, await currentShopStock(id));
  const entropy = randomUUID();
  for (let attempt = 0; attempt < 6; attempt++) {
    const transaction = await redis.watch(key, claimKey, redisKeys.shopBossClears(id), redisKeys.premiumShopRefresh(id), redisKeys.victories(id), redisKeys.adminShopGold(id));
    let inMulti = false;
    let completed = false;
    try {
      const [{ earned, wins, bonusXp }, raw, claimDay, stock] = await Promise.all([
        earnings(id), redis.get(key), redis.get(claimKey), currentShopStock(id),
      ]);
      const wallet = readShopWallet(raw);
      const shop = response(stock, earned, wallet, claimDay);
      if (stock !== offerDay) return { status: 'stale', shop } as const;
      const offer = shop.offers.find(item => item.id === ringId);
      const free = offer?.slot === 'box' && offer.price === 0;
      if (!offer || (expectedFree && !free)) return { status: 'stale', shop } as const;
      const xpStartWins = await readLevelCurveStart(id, wins);
      const decision = quoteShopPurchase(earned, wallet, offer, stock, entropy, false, progressionFromWins(wins, false, xpStartWins, bonusXp).level);
      if (decision.status !== 'buy') return { status: decision.status, shop } as const;

      await transaction.multi();
      inMulti = true;
      await transaction.set(key, JSON.stringify(decision.next));
      const claimedDay = free ? stock.slice(0, 10) : claimDay;
      if (free) await transaction.set(claimKey, stock.slice(0, 10));
      const result = await transaction.exec();
      completed = true;
      if (result.length === (free ? 2 : 1) && result.every(entry => entry === 'OK'))
        return { status: 'bought', paidGold: offer.price, shop: response(stock, earned, decision.next, claimedDay), ...('reward' in decision && { reward: decision.reward }) } as const;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  return { status: 'retry', shop: await readCheckout() } as const;
}

/** Bind reusable cards and any queued effect to the server-owned replay baseline. */
export async function bindRunItems(id: string, day: string, profile: RunProfile, testVisit: string | undefined, receipts: readonly string[], starter: readonly CardId[]) {
  const testIds = receipts.filter(isTestCarryCardId);
  const realIds = receipts.filter(receipt => !isTestCarryCardId(receipt));
  if (testIds.length && !testVisit) return undefined;
  const testKey = testVisit && (testIds.length || !receipts.length) ? redisKeys.adminShopVisit(id, testVisit) : undefined;
  const realKey = redisKeys.ringPurchases(id);
  const keys = testKey ? realIds.length ? [testKey, realKey] : [testKey] : [realKey];
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(keys[0]!, ...keys.slice(1));
    let inMulti = false;
    let completed = false;
    try {
      const [testRaw, realRaw] = await Promise.all([
        testKey ? redis.get(testKey) : Promise.resolve(undefined),
        keys.includes(realKey) ? redis.get(realKey) : Promise.resolve(undefined),
      ]);
      if (testKey && !testRaw) return undefined;
      const testWallet = readShopWallet(testRaw ?? undefined, true);
      const realWallet = readShopWallet(realRaw ?? undefined);
      const test = selectCarryCards(testWallet, testIds);
      const real = selectCarryCards(realWallet, realIds);
      if (!test || !real) return undefined;
      const cardsByReceipt = new Map([...testIds.map((receipt, index) => [receipt, test[index]!] as const),
        ...realIds.map((receipt, index) => [receipt, real[index]!] as const)]);
      const carriedCards = receipts.map(receipt => cardsByReceipt.get(receipt)!);
      if (appendCarriedCards(starter, carriedCards).length !== starter.length + carriedCards.length) return undefined;
      const assigned = assignPandoraEffect(testKey ? testWallet : realWallet, profile.id);
      if (!assigned && !carriedCards.length) return undefined;
      const next: RunProfile = { ...profile, ...(assigned && { pandoraEffect: assigned.effect }), ...(carriedCards.length && { carriedCards }), ...(carriedCards.length === 1 && { carriedCard: carriedCards[0]! }) };
      await transaction.multi();
      inMulti = true;
      if (testKey) await transaction.set(testKey, JSON.stringify(assigned?.wallet ?? testWallet), { expiration: testExpiry() });
      if (!testKey && assigned) await transaction.set(realKey, JSON.stringify(assigned.wallet));
      await transaction.set(redisKeys.runBaseline(id, day, profile.id), JSON.stringify({ ...next, ...(testKey && { testVisit }) }));
      const result = await transaction.exec();
      completed = true;
      if (result.length === (testKey || assigned ? 2 : 1) && result.every(entry => entry === 'OK')) return next;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not start the run with these items. Try again.');
}

/** Save an Album edit without refunding or removing its original purchase receipt. */
export async function updatePlayerAlbum(id: string, action: AlbumAction) {
  const key = redisKeys.ringPurchases(id);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const raw = await redis.get(key);
      const wallet = readShopWallet(raw);
      const carry = changeAlbum(wallet.carry ?? {}, action);
      if (!carry) return undefined;
      await transaction.multi();
      inMulti = true;
      await transaction.set(key, JSON.stringify({ ...wallet, carry }));
      const result = await transaction.exec();
      completed = true;
      if (result[0] === 'OK') return availableCarryCards(carry);
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not update the Album. Try again.');
}

/** A verified first battle credits the bound curse run, at most once. */
export async function creditPandoraBounty(id: string, runId: string, testVisit?: string) {
  const key = testVisit ? redisKeys.adminShopVisit(id, testVisit) : redisKeys.ringPurchases(id);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const wallet = claimPandoraBounty(readShopWallet(await redis.get(key), !!testVisit), runId);
      if (!wallet) return;
      await transaction.multi();
      inMulti = true;
      if (testVisit) await transaction.set(key, JSON.stringify(wallet), { expiration: testExpiry() });
      else await transaction.set(key, JSON.stringify(wallet));
      const result = await transaction.exec();
      completed = true;
      if (result[0] === 'OK') return;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not credit the Pandora bounty. Try saving again.');
}

/** Deposit a card once, and only after the trusted replay verified Greed's bargain and death. */
export async function bankHellCard(id: string, runId: string, card: CardId, testVisit?: string) {
  const key = testVisit ? redisKeys.adminShopVisit(id, testVisit) : redisKeys.ringPurchases(id);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const raw = await redis.get(key);
      if (testVisit && !raw) return;
      const next = recoverCardFromHell(readShopWallet(raw, !!testVisit), runId, card);
      if (!next) return;
      await transaction.multi();
      inMulti = true;
      if (testVisit) await transaction.set(key, JSON.stringify(next), { expiration: testExpiry() });
      else await transaction.set(key, JSON.stringify(next));
      const result = await transaction.exec();
      completed = true;
      if (result[0] === 'OK') return;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not deposit the card from Hell.');
}

/** Serialize offer rolls and selection with the same wallet writes used by shops and Greed. */
async function updateBossRecovery<T extends { next?: ShopWallet }>(id: string, update: (wallet: ShopWallet) => T) {
  const key = redisKeys.ringPurchases(id);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const result = update(readShopWallet(await redis.get(key)));
      if (!result.next) return result;
      await transaction.multi();
      inMulti = true;
      await transaction.set(key, JSON.stringify(result.next));
      const written = await transaction.exec();
      completed = true;
      if (written[0] === 'OK') return result;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not update the boss recovery offer.');
}

export async function offerBossRecovery(id: string, runId: string, deck: readonly CardId[]) {
  const entropy = randomUUID();
  return (await updateBossRecovery(id, wallet => prepareBossRecovery(wallet, runId, deck, entropy))).offer;
}

export async function claimBossRecovery(id: string, runId: string, cardId: CardId | null) {
  const result = await updateBossRecovery(id, wallet => selectBossRecovery(wallet, runId, cardId) ?? {});
  return 'cardId' in result ? { cardId: result.cardId } : undefined;
}

/** A run replay may submit the same wins again. The first awarded value is
 * permanent, including old flat-10 victory records. */
export async function recordVictories(id: string, awards: readonly { member: string; score: number }[]) {
  if (!awards.length) return;
  const key = redisKeys.victories(id);
  for (let attempt = 0; attempt < 6; attempt++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const stored = await Promise.all(awards.map(({ member }) => redis.zScore(key, member)));
      const pending = awards.filter((_, index) => stored[index] == null);
      if (!pending.length) return;
      await transaction.multi();
      inMulti = true;
      await transaction.zAdd(key, ...pending);
      const result = await transaction.exec();
      completed = true;
      if (typeof result[0] === 'number') return;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not save victories after concurrent updates');
}
