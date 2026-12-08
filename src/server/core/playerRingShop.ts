import { appendCarriedCards, availableCarryCards, changeAlbum, consumeAlbumUtilities, isTestCarryCardId, shopStockKey, type AlbumAction } from '../../shared/game/carryCards';
import type { CardId } from '../../shared/game/cards';
import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { progressionFromWins } from '../../shared/game/character';
import { AZRAELS_REMEMBRANCE } from '../../shared/game/equipmentCatalog';
import { bonusXpFromVictoryScore, goldFromVictoryScore } from '../../shared/game/gold';
import { creditBattleJewelry, type BattleJewelryDrop } from '../../shared/game/battleJewelry';
import { prepareBossRecovery, selectBossRecovery } from '../../shared/game/bossRecovery';
import { BASE_CARRY_CAPACITY } from '../../shared/game/capacityUpgrades';
import { readEndlessEarnings } from './endlessEarnings';
import { getItems } from './playerItems';
import { PANDORA_BOX_ITEM, spendItem } from '../../shared/game/items';
import { soldOutJewelry } from '../../shared/game/ringShop';
import { type AppleQuestStage, creditPandoraBox, creditTome, nextUnopenedBox, openPandoraBox, withFoundBoxReceipt, quoteShopCheckout, rollMetatronAppleQuest, completeMetatronAppleQuest, ADMIN_SHOP_GOLD, allShopJewelryOwned, assignPandoraEffect, claimPandoraBounty, pandoraStock, pendingPandoraEffect, shopGoldBalance, recoverCardFromHell, selectCarryCards, readShopWallet, shopCarryUnavailable, shopRingIds, type ShopWallet, type ShopOfferId } from '../../shared/game/ringShop';
import { metatronActiveQuestlines } from '../../shared/game/activeQuestlines';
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
  const [rows, grant, endless] = await Promise.all([
    redis.zRange(redisKeys.victories(id), 0, -1, { by: 'rank' }),
    redis.get(redisKeys.adminShopGold(id)), readEndlessEarnings(id),
  ]);
  const allowance = Number(grant ?? 0);
  return { wins: rows.length, earned: rows.reduce((sum, { score }) => sum + goldFromVictoryScore(score),
    endless.gold + (Number.isSafeInteger(allowance) && allowance > 0 ? allowance : 0)),
    bonusXp: rows.reduce((sum, { score }) => sum + bonusXpFromVictoryScore(score), endless.xp) };
}

/** Current lifetime wins and bonus XP, the totals behind the one player level. */
export async function readLevelTotals(id: string) {
  const { wins, bonusXp } = await earnings(id);
  return { wins, bonusXp };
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

/** The one player level from lifetime totals; Metatron's stock rarity and Pandora rewards read it. */
async function playerLevel(id: string, wins: number, bonusXp: number): Promise<number> {
  return progressionFromWins(wins, false, await readLevelCurveStart(id, wins), bonusXp).level;
}

export async function readPlayerProgress(id: string) {
  const [{ wins, earned, bonusXp }, raw, claimDay, transformed] = await Promise.all([
    earnings(id), redis.get(redisKeys.ringPurchases(id)), redis.get(redisKeys.pandoraDailyClaim(id)), redis.get(redisKeys.azraelRemembrance(id)),
  ]);
  const wallet = readShopWallet(raw);
  const today = getDailyKey();
  const nextEffect = pendingPandoraEffect(wallet);
  const xpStartWins = await readLevelCurveStart(id, wins);
  return { activeQuestlines: metatronActiveQuestlines(wallet.appleQuest), ...(nextEffect && { nextEffect }), ...(claimDay !== today && { pandoraFreeDay: today }), wins, xpStartWins, bonusXp, gold: shopGoldBalance(earned, wallet), shopRings: shopRingIds([...Object.keys(wallet.items), ...(transformed === '1' ? [AZRAELS_REMEMBRANCE] : [])]), carryCards: availableCarryCards(wallet.carry) };
}

function response(offerDay: string, earned: number, wallet: ShopWallet, claimDay: string | null | undefined, level: number): RingShopResponse {
  const nextEffect = pendingPandoraEffect(wallet);
  const { offers, opened } = pandoraStock(offerDay, wallet, false, claimDay ?? undefined, level);
  const card = offers.find(offer => offer.slot === 'card');
  return {
    ...(nextEffect && { nextEffect }),
    ...(wallet.appleQuest && { appleQuest: wallet.appleQuest }),
    offerDay, gold: shopGoldBalance(earned, wallet), owned: shopRingIds(Object.keys(wallet.items)), soldOut: soldOutJewelry(wallet, offerDay, offers),
    offers, opened, collectedAll: allShopJewelryOwned(wallet.items),
    tomeBought: wallet.tomePurchases?.[offerDay] !== undefined,
    carryCards: availableCarryCards(wallet.carry), imbueBought: shopCarryUnavailable(wallet, offerDay, card?.cardId),
  };
}

export async function getRingShop(id: string, day: string): Promise<RingShopResponse> {
  const [{ earned, wins, bonusXp }, raw, claimDay] = await Promise.all([earnings(id), redis.get(redisKeys.ringPurchases(id)), redis.get(redisKeys.pandoraDailyClaim(id))]);
  return response(day, earned, readShopWallet(raw), claimDay, await playerLevel(id, wins, bonusXp));
}

const testExpiry = () => new Date(Date.now() + 60 * 60 * 1000);
/** Checkout always writes the account wallet and serializes its receipts with the Gold debit. */
export async function buyRing(id: string, offerDay: string, ringId: ShopOfferId, expectedFree = false) {
  const key = redisKeys.ringPurchases(id);
  const claimKey = redisKeys.pandoraDailyClaim(id);
  const bagKey = redisKeys.playerItems(id);
  const readCheckout = async () => getRingShop(id, await currentShopStock(id));
  const entropy = randomUUID();
  for (let attempt = 0; attempt < 6; attempt++) {
    const transaction = await redis.watch(key, claimKey, bagKey, redisKeys.shopBossClears(id), redisKeys.premiumShopRefresh(id), redisKeys.victories(id), redisKeys.adminShopGold(id));
    let inMulti = false;
    let completed = false;
    try {
      const [{ earned, wins, bonusXp }, raw, claimDay, stock] = await Promise.all([
        earnings(id), redis.get(key), redis.get(claimKey), currentShopStock(id),
      ]);
      const wallet = readShopWallet(raw);
      const level = await playerLevel(id, wins, bonusXp);
      const shop = response(stock, earned, wallet, claimDay, level);
      if (stock !== offerDay) return { status: 'stale', shop } as const;
      const offer = shop.offers.find(item => item.id === ringId);
      const free = offer?.slot === 'box' && offer.price === 0;
      if (!offer || (expectedFree && !free)) return { status: 'stale', shop } as const;
      const decision = quoteShopCheckout(earned, wallet, offer, stock);
      if (decision.status !== 'buy') return { status: decision.status, shop } as const;

      // Tomes and bought Pandora's Boxes both land in the Inventory bag.
      const items = offer.slot === 'world' ? creditTome(await getItems(id))
        : 'boxItem' in decision ? creditPandoraBox(await getItems(id)) : undefined;
      await transaction.multi();
      inMulti = true;
      if (items) await transaction.set(bagKey, JSON.stringify(items));
      const nextWallet = rollMetatronAppleQuest(decision.next, offer.price, entropy);
      await transaction.set(key, JSON.stringify(nextWallet));
      const claimedDay = free ? stock.slice(0, 10) : claimDay;
      if (free) await transaction.set(claimKey, stock.slice(0, 10));
      const result = await transaction.exec();
      completed = true;
      if (result.length === 1 + Number(free) + Number(!!items) && result.every(entry => entry === 'OK'))
        return { status: 'bought', paidGold: offer.price, ...(items && { items }), shop: response(stock, earned, nextWallet, claimedDay, level) } as const;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  return { status: 'retry', shop: await readCheckout() } as const;
}

// --- OPEN A PANDORA'S BOX FROM THE INVENTORY ---
/**
 * Spends one box from the bag and settles its oldest unopened purchase
 * receipt in the same transaction, so the bag count and the Gold ledger
 * can never disagree. A Tome outcome is credited straight back to the bag.
 */
export async function openInventoryBox(id: string) {
  const walletKey = redisKeys.ringPurchases(id);
  const bagKey = redisKeys.playerItems(id);
  const entropy = randomUUID();
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(walletKey, bagKey, redisKeys.victories(id), redisKeys.adminShopGold(id));
    let active = false;
    let committed = false;
    try {
      const [{ earned, wins, bonusXp }, raw, bag] = await Promise.all([earnings(id), redis.get(walletKey), getItems(id)]);
      const saved = readShopWallet(raw ?? undefined);
      const spent = spendItem(bag, PANDORA_BOX_ITEM);
      if (!spent) return undefined;
      // A bought box settles its purchase receipt; a box found in the world files a free one.
      const bought = nextUnopenedBox(saved);
      const { wallet, receipt } = bought ? { wallet: saved, receipt: bought } : withFoundBoxReceipt(saved);
      const level = await playerLevel(id, wins, bonusXp);
      const opened = openPandoraBox(wallet, receipt, entropy, level, earned)!;
      const items = opened.reward.kind === 'world' ? creditTome(spent) : spent;
      await tx.multi(); active = true;
      await tx.set(walletKey, JSON.stringify(opened.next));
      await tx.set(bagKey, JSON.stringify(items));
      const written = await tx.exec(); committed = true;
      if (written.length === 2 && written.every(entry => entry === 'OK'))
        return { reward: opened.reward, items, gold: shopGoldBalance(earned, opened.next) };
    } finally {
      if (!committed) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error("Could not open the Pandora's Box. Please try again.");
}

/** Hand in ordinary Apples and award the quest card in one transaction. */
export async function turnInMetatronApples(id: string, stage: AppleQuestStage) {
  const walletKey = redisKeys.ringPurchases(id);
  const bagKey = redisKeys.playerItems(id);
  for (let attempt = 0; attempt < 6; attempt++) {
    const tx = await redis.watch(walletKey, bagKey);
    let active = false;
    let committed = false;
    try {
      const [raw, bag] = await Promise.all([redis.get(walletKey), getItems(id)]);
      const result = completeMetatronAppleQuest(readShopWallet(raw), bag, stage);
      if (!result) return undefined;
      await tx.multi();
      active = true;
      await tx.set(walletKey, JSON.stringify(result.wallet));
      await tx.set(bagKey, JSON.stringify(result.items));
      const written = await tx.exec();
      committed = true;
      if (written.length === 2 && written.every(entry => entry === 'OK')) return { items: result.items, cardId: result.cardId };
    } finally {
      if (!committed) {
        if (active) await tx.discard().catch(() => {});
        else await tx.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not hand in the Apples.');
}

/** Bind reusable cards and any queued effect to the server-owned replay baseline. */
/**
 * Binds packed cards (and, for Story, a Pandora effect and the stash boon) to a new run's baseline.
 * cardsOnly binds just the packed cards: a ranked Daily run starts from scratch.
 */
export async function bindRunItems(id: string, day: string, profile: RunProfile, testVisit: string | undefined, receipts: readonly string[], starter: readonly CardId[], cardsOnly = false) {
  const testIds = receipts.filter(isTestCarryCardId);
  const realIds = receipts.filter(receipt => !isTestCarryCardId(receipt));
  if (testIds.length && !testVisit) return undefined;
  const testKey = testVisit && (testIds.length || !receipts.length) ? redisKeys.adminShopVisit(id, testVisit) : undefined;
  const realKey = redisKeys.ringPurchases(id);
  const stashKey = !cardsOnly && !testVisit && (profile.conquestVersion ?? 0) >= 52 ? redisKeys.nextStoryStashBoon(id) : undefined;
  const keys = testKey ? realIds.length ? [testKey, realKey] : [testKey] : [realKey];
  if (stashKey) keys.push(stashKey);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(keys[0]!, ...keys.slice(1));
    let inMulti = false;
    let completed = false;
    try {
      const [testRaw, realRaw, stashBoon] = await Promise.all([
        testKey ? redis.get(testKey) : Promise.resolve(undefined),
        keys.includes(realKey) ? redis.get(realKey) : Promise.resolve(undefined),
        stashKey ? redis.get(stashKey) : Promise.resolve(undefined),
      ]);
      if (testKey && !testRaw) return undefined;
      const testWallet = readShopWallet(testRaw ?? undefined, true);
      const realWallet = readShopWallet(realRaw ?? undefined);
      const capacity = BASE_CARRY_CAPACITY + (profile.startingCapacity?.carry ?? 0);
      const test = selectCarryCards(testWallet, testIds, capacity);
      const real = selectCarryCards(realWallet, realIds, capacity);
      if (!test || !real) return undefined;
      const cardsByReceipt = new Map([...testIds.map((receipt, index) => [receipt, test[index]!] as const),
        ...realIds.map((receipt, index) => [receipt, real[index]!] as const)]);
      const carriedCards = receipts.map(receipt => cardsByReceipt.get(receipt)!);
      if (appendCarriedCards(starter, carriedCards).length !== starter.length + carriedCards.length) return undefined;
      const assigned = cardsOnly ? undefined : assignPandoraEffect(testKey ? testWallet : realWallet, profile.id);
      if (!assigned && !carriedCards.length && !stashKey) return undefined;
      const next: RunProfile = { ...profile, ...(stashBoon === 'pending' && { startingStashBoon: true as const }), ...(assigned && { pandoraEffect: assigned.effect }), ...(carriedCards.length && { carriedCards }), ...(carriedCards.length === 1 && { carriedCard: carriedCards[0]! }) };
      await transaction.multi();
      inMulti = true;
      if (testKey) await transaction.set(testKey, JSON.stringify(assigned?.wallet ?? testWallet), { expiration: testExpiry() });
      if (!testKey && assigned) await transaction.set(realKey, JSON.stringify(assigned.wallet));
      await transaction.set(redisKeys.runBaseline(id, day, profile.id), JSON.stringify({ ...next, ...(receipts.length && { albumReceipts: receipts }), ...(testKey && { testVisit }) }));
      const consumeStashBoon = !!stashKey && stashBoon === 'pending';
      if (stashKey && consumeStashBoon) await transaction.set(stashKey, 'spent');
      const result = await transaction.exec();
      completed = true;
      const writes = testKey || assigned ? 2 : 1;
      if (result.length === writes + Number(consumeStashBoon) && result.every(entry => entry === 'OK')) return next;
    } finally {
      if (!completed) {
        if (inMulti) await transaction.discard().catch(() => {});
        else await transaction.unwatch().catch(() => {});
      }
    }
  }
  throw new Error('Could not start the run with these items. Try again.');
}

/** Save a Hell Coffin edit without refunding or removing its original purchase receipt. */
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
  throw new Error('Could not update the Hell Coffin. Try again.');
}

/** Applies one change to a shop wallet under a Redis watch; a change that returns undefined writes nothing. */
async function changeShopWallet(id: string, testVisit: string | undefined, change: (wallet: ShopWallet) => ShopWallet | undefined, failure: string) {
  const key = testVisit ? redisKeys.adminShopVisit(id, testVisit) : redisKeys.ringPurchases(id);
  for (let i = 0; i < 6; i++) {
    const transaction = await redis.watch(key);
    let inMulti = false;
    let completed = false;
    try {
      const wallet = change(readShopWallet(await redis.get(key), !!testVisit));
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
  throw new Error(failure);
}

/** A verified first battle credits the bound curse run, at most once. */
export const creditPandoraBounty = (id: string, runId: string, testVisit?: string) =>
  changeShopWallet(id, testVisit, wallet => claimPandoraBounty(wallet, runId), 'Could not credit the Pandora bounty. Try saving again.');

/** Jewelry dropped by verified battles joins the collection once per receipt. */
export const creditBattleJewelryDrops = (id: string, drops: readonly BattleJewelryDrop[], testVisit?: string) =>
  drops.length ? changeShopWallet(id, testVisit, wallet => creditBattleJewelry(wallet, drops), 'Could not save battle jewelry. Try saving again.') : Promise.resolve();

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
async function updateShopWallet<T extends { next?: ShopWallet }>(id: string, update: (wallet: ShopWallet) => T) {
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
  throw new Error('Could not update the shop wallet.');
}

/** Retire Utility copies after a verified Story replay, never on selection or practice. */
export async function retireUsedAlbumUtilities(id: string, receipts: readonly string[], slots: readonly number[], all = false) {
  if (!slots.length || !receipts.length) return;
  await updateShopWallet(id, wallet => {
    const carry = consumeAlbumUtilities(wallet.carry, receipts, slots, all);
    return carry && carry !== wallet.carry ? { next: { ...wallet, carry } } : {};
  });
}

export async function offerBossRecovery(id: string, runId: string, deck: readonly CardId[], guaranteed = false) {
  const entropy = randomUUID();
  return (await updateShopWallet(id, wallet => prepareBossRecovery(wallet, runId, deck, entropy, guaranteed))).offer;
}

export async function claimBossRecovery(id: string, runId: string, cardId: CardId | null) {
  const result = await updateShopWallet(id, wallet => selectBossRecovery(wallet, runId, cardId) ?? {});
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
