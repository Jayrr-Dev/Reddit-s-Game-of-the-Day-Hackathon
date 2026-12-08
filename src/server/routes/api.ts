// ===================================================================
// PUBLIC API ROUTES (/api/*)
// Called by the React client inside the post. Each handler validates
// input, delegates to core/ modules, and returns a typed response.
// ===================================================================

import { canAccessStoryMode, rankedDailyOn, DEFAULT_CONQUEST_ENABLED, isConquestFlag, isEndlessRunFlag, isPlayerViewRequest, PLAYER_VIEW_HEADER } from '../../shared/game/features';
import { applyEndlessRun, saveEndlessRun } from '../core/endlessRunFlag';
import { isPlayerBuild } from '../../shared/game/playerBuild';
import { getBuild, writePlayerBuild } from '../core/playerBuild';
import { readDefeatedSins } from '../../shared/game/secretEncounters';
import { CLASS_SPOILS_CONQUEST_VERSION, LATEST_CONQUEST_VERSION, HELL_RETURN_CONQUEST_VERSION, BATTLE_DROPS_CONQUEST_VERSION, isConquestVersion } from '../../shared/game/conquestAreas';
import { capacityTiersForBag, curioBagSnapshot, carrySlotsForBag, isCapacityUpgrade, readCapacityTiers } from '../../shared/game/capacityUpgrades';
import { capacityQuestDrops } from '../../shared/game/capacityQuests';
import { trainingRingProgress } from '../../shared/game/character';
import { creditEndlessEarnings, startEndlessRewards } from '../core/endlessEarnings';
import { randomUUID } from 'node:crypto';
import { countsForLifetimeStats } from '../../shared/game/lifetimeStats';
import { readLifetimeStats, recordLifetimeStoryRun } from '../core/playerLifetimeStats';
import { redisKeys } from '../core/redisKeys';
import { syncStreakFlair } from '../core/streakFlair';
import { withSnoovatars } from '../core/snoovatars';
import { MAX_SHARES_PER_DAY, claimShareSlot, postScoreComment } from '../core/scoreComments';
import { cleanShareMessage } from '../../shared/utils/scoreComment';
import { isLeaderboardBoard } from '../../shared/types/api';
import { discardPlayerItem, getItems, offerApple, recordAppleFinds, spendPlayerItem } from '../core/playerItems';
import { applyCurioAlbumTransfer } from '../../shared/game/run';
import { commitCurioAlbumTransfer, curioAlbumActionDigest } from '../core/playerCurioAlbum';
import { isCurioAlbumTransferAction, readCurioAlbumTransferAnchors, verifyCurioAlbumTransferLog } from '../../shared/game/storyCurioAlbumTransfer';
import { closeHexBoxRun, hexBoxActionDigest, payHexBox } from '../core/playerHexBox';
import { hexBoxLogAllowed, pendingHexSeal, readHexBoxApprovals } from '../../shared/game/hexBox';
import { shinigamiAppleReceipt } from '../../shared/game/shinigami';
import { storyCurioWorldItemReceipts } from '../../shared/game/storyCurioWorldItems';
import { runRespecReceipts } from '../../shared/game/runTomes';
import { getItem, HEX_BOX, isItemId, PANDORA_BOX_ITEM, isShopApple, isWorldKey, itemQuantity, RESPEC_ITEM, SHOP_APPLE } from '../../shared/game/items';
import { Hono, type Context } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import { replayForScore, replayForScoreAndUnlocks, replayRankedDailyAndUnlocks } from '../../shared/game/replayForScore';
import { readRankedDaily, readRankedDailyStart } from '../../shared/game/rankedDaily';
import { isRankedDailyAttempt, startRankedDaily } from '../core/rankedDailyRun';
import { getUnlocks, recordUnlocks } from '../core/playerUnlocks';
import { isCardId } from '../../shared/game/cards';
import { isStarterName, starterDeck } from '../../shared/game/starters';
import { isActiveCard } from '../../shared/game/cardAvailability';
import { isCarryCardId, isCarrySelection, isCarriedDeck, isShopStockKey, isTestCarryCardId } from '../../shared/game/carryCards';
import { openInventoryBox, turnInMetatronApples, updatePlayerAlbum } from '../core/playerRingShop';
import { bossRecoveryDeck, bossRecoveryRequest, isBossRecoveryRunId } from '../../shared/game/bossRecovery';
import { bankHellCard, claimBossRecovery, offerBossRecovery, bindRunItems, creditBattleJewelryDrops, creditPandoraBounty, currentShopStock, recordShopBossClear, buyRing, readLevelTotals, getRingShop, grantAdminShopGold, readPlayerProgress, recordVictories, retireUsedAlbumUtilities } from '../core/playerRingShop';
import { isPandoraRunEffect } from '../../shared/game/pandora';
import { isAppleQuestStage, isShopOfferId, shopRingIds } from '../../shared/game/ringShop';
import { goldRewardFor, hasPandoraDrops, scoreForVictory, victoryItemReceipts } from '../../shared/game/gold';
import { victoryJewelryDrops } from '../../shared/game/battleJewelry';
import { runOverburden, usesOverburden } from '../../shared/game/overburden';
import { MAX_RUN_ACTIONS } from '../../shared/game/rules';
import {
  canOpenHexBox,
  computeScore,
  isRunAction,
  isRunOver,
  type RunAction,
} from '../../shared/game/run';
import type {
  BuyRingResponse,
  RingShopResponse,
  FinishRunRequest,
  FinishRunResponse,
  InitResponse,
  LeaderboardResponse,
  EndlessProgressResponse,
  ShareScoreResponse,
  ProfileResponse,
  SaveUnitStatsRequest,
  SaveUnitStatsResponse,
  StartRunResponse,
  RunProfile,
  UseItemRequest,
  UseItemResponse,
  DiscardItemResponse,
  OpenBoxResponse,
} from '../../shared/types/api';
import { getDailyKey } from '../../shared/utils/dailyKey';
import { getCurrentPostDailyKey } from '../core/dailyPost';
import {
  getBestScore,
  getRank,
  getTopScores,
  recordScore,
} from '../core/leaderboard';
import { beginRun, completeRun, hasStartedRankedRun } from '../core/rankedRun';
import { recordNextStoryStashBoon } from '../core/storyStashBoon';
import { getStreak, recordPlay } from '../core/streaks';
import { jsonError, toErrorMessage } from '../http/errors';
import { isAdminUsername, isCurrentUserAdmin } from '../core/admins';
import { activateUnitOverrides, saveUnitOverride } from '../core/unitOverrides';
import { HEROES } from '../../shared/game/heroes';
import { getUnitOverrides, isUnitStatOverride } from '../../shared/game/unitOverrides';

export const api = new Hono();

const hasAdminTools = (c: Context) => isPlayerViewRequest(c.req.header(PLAYER_VIEW_HEADER))
  ? Promise.resolve(false)
  : isCurrentUserAdmin();

// --- MIDDLEWARE ---
// Every request runs the shared rules with the admin's current unit
// stats, so a run replay scores with the numbers the player fought.
api.use('*', async (_c, next) => {
  await activateUnitOverrides();
  await next();
});

// --- HELPERS ---

/** True when the body holds a bounded list of well-formed run actions. */
const isFinishRunRequest = (body: unknown): body is FinishRunRequest =>
  typeof body === 'object' &&
  body !== null &&
  (!('runId' in body) || (typeof body.runId === 'string' && /^[a-f0-9-]{36}$/.test(body.runId))) &&
  'actions' in body &&
  Array.isArray(body.actions) &&
  body.actions.length <= MAX_RUN_ACTIONS &&
  body.actions.every((action: unknown) => isRunAction(action));

/** True when the body names a catalog hero and a valid override or null. */
const isSaveUnitStatsRequest = (body: unknown): body is SaveUnitStatsRequest =>
  typeof body === 'object' &&
  body !== null &&
  'heroId' in body &&
  typeof body.heroId === 'string' &&
  Object.hasOwn(HEROES, body.heroId) &&
  'override' in body &&
  (body.override === null || isUnitStatOverride(body.override));

/** Saves a ranked score and returns the player's best and rank. */
const recordRankedScore = async (
  dailyKey: string,
  username: string,
  score: number
) => {
  const bestScoreToday = await recordScore(dailyKey, username, score);
  const rank = await getRank(dailyKey, username);
  return { bestScoreToday, rank };
};

api.get('/profile',async c => {
  const id=context.userId;
  if(!id)return jsonError(c,401,'Sign in to load your profile');
  const [build, progress, items, unlocks, lifetimeStats] = await Promise.all([
    getBuild(id), readPlayerProgress(id), getItems(id), getUnlocks(id), readLifetimeStats(id),
  ]);
  return c.json<ProfileResponse>({ build, ...progress, items, unlocks, ...(lifetimeStats && { lifetimeStats }) });
});
const isShopVisitId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);

api.get('/shop/rings', async c => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to enter the jewelry shop');
  c.header('Cache-Control', 'private, no-store');
  const day = await currentShopStock(id);
  if (await hasAdminTools(c)) await grantAdminShopGold(id);
  return c.json<RingShopResponse>(await getRingShop(id, day));
});
api.post('/shop/apple', async c => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to offer an Apple');
  const body: unknown = await c.req.json().catch(() => null);
  const choice = body && typeof body === 'object' && 'itemId' in body ? body.itemId : SHOP_APPLE;
  if (!isShopApple(choice)) return jsonError(c, 400, 'Choose an Apple or a Realm Apple.');
  const testVisit = body && typeof body === 'object' && 'testVisit' in body ? body.testVisit : undefined;
  if (testVisit !== undefined) return jsonError(c, 400, 'Reopen the Shop to use your account Inventory.');
  const items = await offerApple(id, choice);
  if (!items) return jsonError(c, 400, 'You do not have an Apple.');
  return c.json({ items });
});
api.post('/shop/apple-quest/complete', async c => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to offer the Apples.');
  const body: unknown = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('stage' in body) || !isAppleQuestStage(body.stage))
    return jsonError(c, 400, 'Choose an active Apple quest.');
  const result = await turnInMetatronApples(id, body.stage);
  if (!result) return jsonError(c, 400, 'No active quest or not enough Apples.');
  return c.json(result);
});
api.post('/shop/rings/buy', async c => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to buy jewelry');
  const body: unknown = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object' || !('ringId' in body) || !isShopOfferId(body.ringId) ||
    !('offerDay' in body) || !isShopStockKey(body.offerDay))
    return jsonError(c, 400, 'Invalid jewelry offer');
  if ('testVisit' in body) return c.json<BuyRingResponse>({
    status: 'stale', shop: await getRingShop(id, await currentShopStock(id)),
  });
  const expectedFree = 'expectedFree' in body && body.expectedFree === true;
  return c.json<BuyRingResponse>(await buyRing(id, body.offerDay, body.ringId, expectedFree));
});
api.post('/profile',async c => {
  const id=context.userId;
  if(!id)return jsonError(c,401,'Sign in to save your profile');
  const build:unknown=await c.req.json();
  if(!isPlayerBuild(build))return jsonError(c,400,'Invalid character or starter deck');
  const result = await writePlayerBuild(id, build);
  return result.status === 'saved' ? c.json({saved:true}) : jsonError(c,400,'Reopen Profile to load your current skills.');
});
api.post('/profile/respec-skills', async c => {
  const id = context.userId;
  if (!id) return jsonError(c,401,'Sign in to respec your skills.');
  const build: unknown = await c.req.json().catch(() => null);
  if (!isPlayerBuild(build)) return jsonError(c,400,'Invalid character or starter deck.');
  const result = await writePlayerBuild(id, build, await readPlayerProgress(id));
  if (result.status === 'respec') return c.json({ build: result.build, items: result.items });
  if (result.status === 'stale') return jsonError(c,400,'Reopen Profile to load your current skills.');
  if (result.status === 'empty') return jsonError(c,400,'There are no skills to refund.');
  return jsonError(c,400,'A Tome of Regret is required.');
});

// --- POST /api/profile/use-item ---
// Spends one item from the player's bag; admins (checked here) spend none.
api.post('/profile/use-item', async (c) => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to use items');
  const { itemId } = await c.req.json<Partial<UseItemRequest>>();
  if (!isItemId(itemId) || isCapacityUpgrade(getItem(itemId))) return jsonError(c, 400, 'That item cannot be spent or trashed.');
  if (itemId === HEX_BOX) return jsonError(c, 400, 'Open the Hex Box on the story map.');
  if (isShopApple(itemId)) return jsonError(c, 400, 'Offer the Apple at Metatron’s shop.');
  if (isWorldKey(itemId)) return jsonError(c, 400, 'This key has no unlock yet.');
  if (itemId === PANDORA_BOX_ITEM) return jsonError(c, 400, "Open the Pandora's Box from your Inventory.");
  const result = await spendPlayerItem(id, itemId, await hasAdminTools(c));
  if (!result) return jsonError(c, 400, 'You have none of that item');
  return c.json<UseItemResponse>(result);
});
// --- POST /api/profile/open-box ---
// Opens one Pandora's Box from the bag; the server rolls and records the outcome.
api.post('/profile/open-box', async (c) => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, "Sign in to open a Pandora's Box");
  const result = await openInventoryBox(id);
  if (!result) return jsonError(c, 400, "You have no Pandora's Box to open");
  return c.json<OpenBoxResponse>(result);
});
// --- POST /api/profile/discard-item ---
// The Inventory trash: destroys every copy of one item in the player's bag.
api.post('/profile/discard-item', async (c) => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to trash items');
  const { itemId } = await c.req.json<Partial<UseItemRequest>>();
  if (!isItemId(itemId) || isCapacityUpgrade(getItem(itemId))) return jsonError(c, 400, 'That item cannot be spent or trashed.');
  return c.json<DiscardItemResponse>({ items: await discardPlayerItem(id, itemId) });
});
// --- POST /api/profile/album ---
api.post('/profile/album', async (c) => {
  const id = context.userId;
  if (!id) return jsonError(c, 401, 'Sign in to edit your Hell Coffin');
  const action: unknown = await c.req.json().catch(() => null);
  if (!action || typeof action !== 'object' || !('id' in action) || !('type' in action) ||
    !isCarryCardId(action.id)) return jsonError(c, 400, 'Invalid Hell Coffin card');
  if ('testVisit' in action) return jsonError(c, 400, 'Edit your cards in the Hell Coffin');
  if (isTestCarryCardId(action.id)) return jsonError(c, 400, 'Invalid Hell Coffin card');
  const selection = action.type === 'swap' && 'with' in action && isCarryCardId(action.with) && !isTestCarryCardId(action.with)
      ? { type: 'swap' as const, id: action.id, with: action.with } : undefined;
  if (!selection) return jsonError(c, 400, 'Invalid Hell Coffin action');
  const carryCards = await updatePlayerAlbum(id, selection);
  return carryCards ? c.json({ carryCards }) : jsonError(c, 400, 'Those cards are no longer in those slots');
});

/** Read the installation override, or the current release default. */
const conquestEnabled = async (): Promise<boolean> => {
  const saved = await redis.get(redisKeys.conquestEnabled());
  return saved === 'true' ? true : saved === 'false' ? false : DEFAULT_CONQUEST_ENABLED;
};

api.post('/admin/feature-flags', async c => {
  if (!(await hasAdminTools(c))) return jsonError(c, 403, 'Admins only');
  const flags: unknown = await c.req.json().catch(() => null);
  if (!isConquestFlag(flags)) return jsonError(c, 400, 'Invalid feature flag');
  await redis.set(redisKeys.conquestEnabled(), String(flags.conquestEnabled));
  return c.json({ conquestEnabled: flags.conquestEnabled });
});

api.post('/admin/endless-run', async c => {
  if (!(await hasAdminTools(c))) return jsonError(c, 403, 'Admins only');
  const flags: unknown = await c.req.json().catch(() => null);
  if (!isEndlessRunFlag(flags)) return jsonError(c, 400, 'Invalid feature flag');
  await saveEndlessRun(flags.endlessRun);
  return c.json({ endlessRun: flags.endlessRun });
});

// --- GET /api/init ---
// Everything the game needs on first paint: day, player, best score, streak.
api.get('/init', async (c) => {
  const { postId, userId } = context;
  if (!postId) return jsonError(c, 400, 'postId is missing from context');

  try {
    const dailyKey = getCurrentPostDailyKey();
    const username = (await reddit.getCurrentUsername()) ?? null;
    const [bestScoreToday, streak, startedRanked, progress, allowConquest, endlessRun] = await Promise.all([
      username ? getBestScore(dailyKey, username) : null,
      userId ? getStreak(userId, getDailyKey()) : { current: 0, best: 0 },
      userId ? hasStartedRankedRun(dailyKey, userId) : false,
      userId ? readPlayerProgress(userId) : { wins: 0, xpStartWins: 0, bonusXp: 0, gold: 0 },
      conquestEnabled(),
      applyEndlessRun(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId,
      dailyKey,
      appVersion: context.appVersion,
      username,
      ...(userId && { accountId: userId, lifetimeWins: progress.wins, xpStartWins: progress.xpStartWins, bonusXp: progress.bonusXp, gold: progress.gold }),
      ...('pandoraFreeDay' in progress && progress.pandoraFreeDay && { pandoraFreeDay: progress.pandoraFreeDay }),
      bestScoreToday,
      streak,
      hasStartedRankedRun: startedRanked,
      isAdmin: isAdminUsername(username),
      conquestEnabled: allowConquest,
      endlessRun,
      // The middleware already loaded them for this request.
      unitOverrides: getUnitOverrides(),
    });
  } catch (error) {
    console.error('api/init failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

// --- POST /api/run/start ---
// Marks the day's ranked run as begun. Logged-out players only practice.
api.post('/run/start', async (c) => {
  const { userId } = context;
  try {
    const [publicStoryEnabled, isAdmin] = await Promise.all([conquestEnabled(), hasAdminTools(c)]);
    if (!canAccessStoryMode(publicStoryEnabled, isAdmin)) return jsonError(c, 403, 'Campaign is locked.');
    if (!userId) return c.json<StartRunResponse>({ type: 'runStart', isRanked: false });
    const body: unknown = await c.req.json().catch(() => null);
    const day = getCurrentPostDailyKey();
    const [{ wins, xpStartWins, bonusXp, shopRings, activeQuestlines, carryCards }, build, unlocks, bag] = await Promise.all([readPlayerProgress(userId), getBuild(userId), getUnlocks(userId), getItems(userId)]);
    const record = body && typeof body === 'object' ? body as Record<string, unknown> : {};
    const requested = record.bringCards ?? (record.bringCard === undefined ? [] : [record.bringCard]);
    if (!isCarrySelection(requested) || requested.length > carrySlotsForBag(bag)) return jsonError(c, 400, 'Invalid card selection');
    if (carryCards.some(card => requested.includes(card.id) && !isActiveCard(card.cardId))) return jsonError(c, 400, 'Traps are temporarily unavailable.');
    if (record.starter !== undefined && !isStarterName(record.starter)) return jsonError(c, 400, 'Invalid starter deck');
    const starter = isStarterName(record.starter) ? record.starter : build.selected;
    const deck = build.decks[starter] ?? starterDeck(starter);
    const profile: RunProfile = { id: randomUUID(), startingTomes: itemQuantity(bag, RESPEC_ITEM), startingCapacity: capacityTiersForBag(bag, activeQuestlines.length, unlocks.killedUnits, curioBagSnapshot(bag, carryCards, build.bag)), ...(unlocks.defeatedSins && { defeatedSins: unlocks.defeatedSins }), wins, xpStartWins, bonusXp, shopRings, storyStarter: starter, cardRules: 1, progressionVersion: 2, conquestVersion: LATEST_CONQUEST_VERSION, vigorVersion: 1, spoilsFive: true };
    const withItems = await bindRunItems(userId, day, profile, undefined, requested, deck);
    // With the ranked Daily Run on, Story Mode is practice: only the Daily run claims the day's ranked attempt.
    const storyRanks = !rankedDailyOn();
    if (withItems) {
      const isRanked = storyRanks && !withItems.pandoraEffect && !withItems.carriedCards?.length && await beginRun(day, userId);
      return c.json<StartRunResponse>({ type: 'runStart', isRanked, profile: withItems, build });
    }
    if (requested.length) return jsonError(c, 400, 'One or more packed cards are unavailable or do not fit this deck. Pick again.');
    const isRanked = storyRanks && await beginRun(day, userId);
    await redis.set(redisKeys.runBaseline(userId, day, profile.id), JSON.stringify(profile));
    return c.json<StartRunResponse>({ type: 'runStart', isRanked, profile, build });
  } catch (error) {
    console.error('api/run/start failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

/** A logged level sync may claim no more wins or XP than the profile holds now (totals only grow). */
async function levelSyncsAllowed(userId: string, actions: readonly RunAction[], xpStartWins: number | undefined) {
  const syncs = actions.flatMap(action => action.type === 'syncLevel' ? [action] : []);
  if (!syncs.length) return true;
  if (xpStartWins === undefined) return false;
  const totals = await readLevelTotals(userId);
  return syncs.every(sync => sync.xpStartWins === xpStartWins && sync.wins <= totals.wins && sync.bonusXp <= totals.bonusXp);
}

async function verifyProgress(day: string, body: FinishRunRequest, userId: string | undefined, ending = false,
  checkedBaseline?: Readonly<Record<string, unknown>>, dryRun = false) {
  if (!body.runId) return verifyCurioAlbumTransferLog(body.actions, [], curioAlbumActionDigest) && hexBoxLogAllowed(body.actions, [], hexBoxActionDigest) ? { run: replayForScore(day, body.actions), testVisit: undefined } : null;
  if (!userId) return null;
  const baseline = checkedBaseline ? undefined : await redis.get(redisKeys.runBaseline(userId, day, body.runId));
  if (!checkedBaseline && baseline == null) return null;
  // One replay both verifies the run and finds what it unlocked.
  const saved: unknown = checkedBaseline ?? JSON.parse(baseline!);
  const hexBoxApprovals = readHexBoxApprovals(saved);
  if (!hexBoxLogAllowed(body.actions, hexBoxApprovals, hexBoxActionDigest, ending)) return null;
  const storedAlbumTransfers = saved && typeof saved === 'object' && 'curioAlbumTransfers' in saved ? saved.curioAlbumTransfers : undefined;
  const albumAnchors = readCurioAlbumTransferAnchors(storedAlbumTransfers);
  const albumLog = albumAnchors && verifyCurioAlbumTransferLog(body.actions, albumAnchors, curioAlbumActionDigest, ending);
  if (!albumLog) return null;
  const wins = typeof saved === 'number' ? saved :
    saved && typeof saved === 'object' && 'wins' in saved && typeof saved.wins === 'number' ? saved.wins : 0;
  const shopRings = saved && typeof saved === 'object' && 'shopRings' in saved ? shopRingIds(saved.shopRings) : [];
  const effect = saved && typeof saved === 'object' && 'pandoraEffect' in saved && isPandoraRunEffect(saved.pandoraEffect) ? saved.pandoraEffect : undefined;
  const testVisit = saved && typeof saved === 'object' && 'testVisit' in saved && isShopVisitId(saved.testVisit) ? saved.testVisit : undefined;
  const cardRules = saved && typeof saved === 'object' && 'cardRules' in saved && saved.cardRules === 1 ? 1 as const : undefined;
  const carried = saved && typeof saved === 'object' && 'carriedCards' in saved && isCarriedDeck(saved.carriedCards) ? saved.carriedCards : saved && typeof saved === 'object' && 'carriedCard' in saved && isCardId(saved.carriedCard) ? saved.carriedCard : undefined;
  const legacyProgression = !(saved && typeof saved === 'object' && 'progressionVersion' in saved && saved.progressionVersion === 2);
  const conquestVersion = saved && typeof saved === 'object' && 'conquestVersion' in saved && isConquestVersion(saved.conquestVersion) ? saved.conquestVersion : undefined;
  if ((conquestVersion ?? 0) >= CLASS_SPOILS_CONQUEST_VERSION) {
    const starter = saved && typeof saved === 'object' && 'storyStarter' in saved ? saved.storyStarter : undefined;
    const [chosen, ...rest] = body.actions.filter(action => action.type === 'starterDeck');
    if (!isStarterName(starter) || !chosen || chosen.name !== starter || rest.length) return null;
  }
  const xpStartWins = saved && typeof saved === 'object' && 'xpStartWins' in saved &&
    typeof saved.xpStartWins === 'number' && Number.isSafeInteger(saved.xpStartWins) && saved.xpStartWins >= 0 ? saved.xpStartWins : undefined;
  if (!await levelSyncsAllowed(userId, body.actions, xpStartWins)) return null;
  const legacyVigor = !(saved && typeof saved === 'object' && 'vigorVersion' in saved && saved.vigorVersion === 1);
  const bonusXp = saved && typeof saved === 'object' && 'bonusXp' in saved &&
    typeof saved.bonusXp === 'number' && Number.isSafeInteger(saved.bonusXp) ? saved.bonusXp : 0;
  const defeatedSins = saved && typeof saved === 'object' && 'defeatedSins' in saved ? readDefeatedSins(saved.defeatedSins) : [];
  const spoilsFive = saved && typeof saved === 'object' && 'spoilsFive' in saved && saved.spoilsFive === true;
  const startingTomes = saved && typeof saved === 'object' && 'startingTomes' in saved &&
    typeof saved.startingTomes === 'number' && Number.isSafeInteger(saved.startingTomes) && saved.startingTomes >= 0 ? saved.startingTomes : undefined;
  const startingCapacity = saved && typeof saved === 'object' && 'startingCapacity' in saved ? readCapacityTiers(saved.startingCapacity) : undefined;
  const rankedDaily = saved && typeof saved === 'object' && 'rankedDaily' in saved ? readRankedDaily(saved.rankedDaily) : undefined;
  const { state: run, unlocks, rejected } = rankedDaily
    ? replayRankedDailyAndUnlocks(day, body.actions, { id: body.runId, wins: 0, ...(conquestVersion && { conquestVersion }), ...(carried && { carriedCards: typeof carried === 'string' ? [carried] : carried }), rankedDaily })
    : replayForScoreAndUnlocks(day, body.actions, wins, shopRings, effect, cardRules, carried, legacyProgression, conquestVersion, xpStartWins, legacyVigor, bonusXp, defeatedSins, !!spoilsFive, body.runId, startingTomes, startingCapacity,
    !testVisit && saved && typeof saved === 'object' && 'startingStashBoon' in saved && saved.startingStashBoon === true ? true : undefined);
  const sealAction = pendingHexSeal(body.actions, hexBoxApprovals, hexBoxActionDigest);
  if (checkedBaseline || dryRun || albumLog.pending) return { run, testVisit, sealAction, albumAction: albumLog.pending, rejected };
  if (run.phase.kind === 'fallen' && run.phase.battlefield && run.promisedToGreed) await bankHellCard(userId, body.runId, run.promisedToGreed, testVisit);
  if (effect === 'half-life' && run.goldVictories.length > 0) await creditPandoraBounty(userId, body.runId, testVisit);
  const runId = body.runId;
  const risingBattleDrops = (run.conquestVersion ?? 0) >= BATTLE_DROPS_CONQUEST_VERSION;
  const loot = runOverburden(run);
  await recordAppleFinds(userId, [
    ...(!testVisit || !risingBattleDrops ? victoryItemReceipts(runId, run.goldVictories, risingBattleDrops, hasPandoraDrops(run.conquestVersion)).filter(drop => !!testVisit || !loot.deferredItemIds.has(drop.id)) : []),
    ...(ending && !testVisit ? loot.keptItems : []),
    ...(!testVisit && run.shinigamiTradedApple ? [shinigamiAppleReceipt(runId)] : []),
    ...(!testVisit ? capacityQuestDrops(run) : []),
    ...(!testVisit ? storyCurioWorldItemReceipts(runId, run) : []),
    ...(run.worldShopPurchases ?? []).map((item, index) => ({ id: runId + ':world-shop:' + index, item })),
    ...(run.foundHexBox ? [{ id: runId + ':hex-box-event', item: HEX_BOX } as const] : []),
    ...runRespecReceipts(runId, run),
  ]);
  if (risingBattleDrops) await creditBattleJewelryDrops(userId,
    usesOverburden(run) && !testVisit ? (ending ? loot.keptJewelry : []) : victoryJewelryDrops(runId, run.goldVictories, hasPandoraDrops(run.conquestVersion)), testVisit);
  if (testVisit) return { run, testVisit };
  if (saved && typeof saved === 'object' && 'albumReceipts' in saved && isCarrySelection(saved.albumReceipts)) {
    await retireUsedAlbumUtilities(userId, saved.albumReceipts, run.consumedAlbumUtilitySlots ?? [], (run.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION);
  }
  if (run.transformedIronRing) await redis.set(redisKeys.azraelRemembrance(userId), '1', { nx: true });
  await recordUnlocks(userId, unlocks);
  const awards = run.goldVictories.map(({ stop, encounter, battle, waves, pushes, xp, artifactGoldPercent, worldCurseGoldPercent, godlyBlessing }, index) => ({
    member: runId + ':' + index, score: scoreForVictory(goldRewardFor(runId, stop, encounter, effect, battle, waves, pushes, undefined, artifactGoldPercent, worldCurseGoldPercent, godlyBlessing), waves, xp)
  }));
  await recordVictories(userId, awards);
  return { run, testVisit, sealAction: pendingHexSeal(body.actions, hexBoxApprovals, hexBoxActionDigest) };
}
api.post('/run/progress', async (c) => {
  const body: unknown = await c.req.json();
  if (!isFinishRunRequest(body) || !body.runId) return jsonError(c, 400, 'Invalid progress log');
  const verified = await verifyProgress(getCurrentPostDailyKey(), body, context.userId);
  return verified?.run ? c.json({ saved: true, ...('sealAction' in verified && verified.sealAction && { sealAction: verified.sealAction }), ...('albumAction' in verified && verified.albumAction && { albumAction: verified.albumAction }) }) : jsonError(c, 400, 'Unknown run');
});

api.post('/run/curio-album', async c => {
  const userId = context.userId;
  if (!userId) return jsonError(c, 401, 'Sign in before transferring a card to the Hell Coffin.');
  const body: unknown = await c.req.json().catch(() => null);
  if (!isFinishRunRequest(body) || !isBossRecoveryRunId(body.runId) || !('transfer' in body) ||
      !isCurioAlbumTransferAction(body.transfer) || body.actions.length >= MAX_RUN_ACTIONS)
    return jsonError(c, 400, 'Invalid Hell Coffin transfer.');
  const transfer = body.transfer;
  const day = getCurrentPostDailyKey();
  const action = await commitCurioAlbumTransfer(userId, day, body.runId, body.actions, transfer, async saved => {
    const verified = await verifyProgress(day, body, userId, false, saved);
    return !!verified && !verified.testVisit && !('albumAction' in verified && verified.albumAction) &&
      !('sealAction' in verified && verified.sealAction) && applyCurioAlbumTransfer(verified.run, transfer) !== verified.run;
  });
  return action ? c.json({ action }) : jsonError(c, 400, 'This card cannot be transferred or the Hell Coffin has no room.');
});

api.post('/run/hex-box', async c => {
  const { userId } = context;
  if (!userId) return jsonError(c, 401, 'Log in before opening a Hex Box.');
  const body: unknown = await c.req.json().catch(() => null);
  if (!isFinishRunRequest(body) || !isBossRecoveryRunId(body.runId) || !('index' in body) ||
    typeof body.index !== 'number' || !Number.isSafeInteger(body.index) || body.index < 0 || body.actions.length >= MAX_RUN_ACTIONS)
    return jsonError(c, 400, 'Invalid Hex Box selection.');
  const day = getCurrentPostDailyKey();
  const verified = await verifyProgress(day, body, userId);
  const card = verified?.run.deck[body.index];
  if (!verified || verified.testVisit || !card || !canOpenHexBox(verified.run, body.index))
    return jsonError(c, 400, 'Seal one eligible card from the story map or camp. Gifts from Hell stay in this run.');
  const result = await payHexBox(userId, day, body.runId, card, {
    index: body.index, actionCount: body.actions.length, digest: hexBoxActionDigest(body.actions),
  }, body.actions);
  return result ? c.json(result) : jsonError(c, 400, 'No Hex Box available, or the Hell Coffin already has two copies of that card.');
});

// --- POST /api/run/finish ---
// Replays the action log with the shared engine, so the score on the board
// is the score the rules produce, not a number the client claims.
api.post('/run/finish', async (c) => {
  const { userId } = context;
  const body: unknown = await c.req.json();
  if (!isFinishRunRequest(body)) return jsonError(c, 400, 'Invalid run log');

  try {
    const dailyKey = getCurrentPostDailyKey();
    const verified = await verifyProgress(dailyKey, body, userId, true, undefined, true);
    const finalState = verified?.run;
    if (!finalState) return jsonError(c, 400, 'Unknown run');
    if (!isRunOver(finalState)) {
      // DIVERGENCE REPORT: name the first logged step the server's replay refused,
      // so a "not over" save can be traced to the rule that differs.
      const stuck = 'rejected' in verified ? verified.rejected : undefined;
      const where = stuck ? ` (server replay refused step ${stuck.index + 1} of ${body.actions.length}: ${stuck.type} during ${stuck.phase} at stop ${stuck.stop})`
        : ` (server replay ended in ${finalState.phase.kind} at stop ${finalState.stop})`;
      console.error('api/run/finish replay diverged', body.runId, where);
      return jsonError(c, 400, 'Run is not over' + where);
    }

    const score = computeScore(finalState.stats);
    const username = await reddit.getCurrentUsername();
    if (!userId || !username) return jsonError(c, 401, 'Log in to save scores');
    if (body.runId && !verified.testVisit && !await closeHexBoxRun(userId, dailyKey, body.runId, finalState.sealedHexCards ?? [], body.actions))
      return jsonError(c, 400, 'The run has a pending card commitment. Resume the accepted action before finishing.');
    if (!await verifyProgress(dailyKey, body, userId, true)) return jsonError(c, 400, 'Unknown run');
    if (finalState.earnedNextStashBoon && !verified.testVisit && isBossRecoveryRunId(body.runId))
      await recordNextStoryStashBoon(userId, body.runId);
    if (body.runId && finalState.goldVictories.some(win => win.encounter === 'champion'))
      await recordShopBossClear(userId, body.runId);

    if (!verified.testVisit && isBossRecoveryRunId(body.runId) && countsForLifetimeStats(finalState))
      await recordLifetimeStoryRun(userId, body.runId, finalState.stats, getDailyKey());

    // Ranked Daily on: only its run ranks (packed cards allowed). Off: the Story rules as before.
    const completedRanked = (rankedDailyOn() ? !!finalState.rankedDaily && await isRankedDailyAttempt(userId, dailyKey, body.runId) : !finalState.pandoraEffect && !finalState.carriedCards?.length) && await completeRun(dailyKey, userId);
    const isRanked = !finalState.earnedNextStashBoon && completedRanked;
    const [board, streak] = await Promise.all([
      isRanked
        ? recordRankedScore(dailyKey, username, score)
        : getBestScore(dailyKey, username).then((best) => ({
            bestScoreToday: best,
            rank: null,
          })),
      // Streaks count real days played, so they use today's key, not the post's.
      recordPlay(userId, getDailyKey()),
    ]);
    await syncStreakFlair(username, streak);

    const deck = !verified.testVisit && !finalState.earnedNextStashBoon && bossRecoveryDeck(finalState);
    const bossRecovery = deck && isBossRecoveryRunId(body.runId) ? await offerBossRecovery(userId, body.runId, deck, true) : undefined;
    return c.json<FinishRunResponse>({
      ...(bossRecovery && { bossRecovery }),
      ...(finalState.sealedHexCards?.length && { sealedHexCards: finalState.sealedHexCards }),
      type: 'runFinish',
      score,
      stats: finalState.stats,
      isRanked,
      bestScoreToday: board.bestScoreToday,
      rank: board.rank ?? (await getRank(dailyKey, username)),
      streak,
    });
  } catch (error) {
    console.error('api/run/finish failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

// --- POST /api/daily-ranked/start ---
// Claims today's one ranked Daily Run with the drafted deck.
api.post('/daily-ranked/start', async c => {
  const { userId } = context;
  if (!rankedDailyOn()) return jsonError(c, 403, 'The Daily Run is off.');
  if (!userId) return jsonError(c, 401, 'Sign in to play the ranked Daily Run.');
  const input = readRankedDailyStart(await c.req.json().catch(() => null));
  if (!input) return jsonError(c, 400, 'Invalid Daily Run draft.');
  try {
    const result = await startRankedDaily(userId, getCurrentPostDailyKey(), input);
    if ('error' in result) return jsonError(c, result.status, result.error);
    return c.json<StartRunResponse>({ type: 'runStart', isRanked: result.isRanked, profile: result.profile });
  } catch (error) {
    console.error('api/daily-ranked/start failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

api.post('/endless/start', async c => {
  const { userId } = context;
  if (!userId) return jsonError(c, 401, 'Sign in to earn Endless rewards.');
  const input: unknown = await c.req.json().catch(() => null);
  if (!input || typeof input !== 'object' || !('number' in input) || typeof input.number !== 'number' ||
      !Number.isSafeInteger(input.number) || input.number < 1) return jsonError(c, 400, 'Invalid Endless draft.');
  const [progress, build] = await Promise.all([readPlayerProgress(userId), getBuild(userId)]);
  const { wins, xpStartWins, bonusXp, shopRings } = progress;
  return c.json(await startEndlessRewards(userId, getCurrentPostDailyKey(), input.number, {
    wins, xpStartWins, bonusXp, shopRings, rings: trainingRingProgress(), edits: build.character,
  }));
});

api.post('/endless/progress', async c => {
  const { userId } = context;
  if (!userId) return jsonError(c, 401, 'Sign in to earn Endless rewards.');
  const earned = await creditEndlessEarnings(userId, await c.req.json().catch(() => null));
  if (!earned) return jsonError(c, 400, 'Could not verify Endless progress.');
  const username = await reddit.getCurrentUsername();
  const streak = await recordPlay(userId, getDailyKey());
  if (username && earned.waves > 0) {
    await recordScore(earned.day, username, earned.waves, 'dailyRun');
    await syncStreakFlair(username, streak);
  }
  return c.json<EndlessProgressResponse>({ ...earned.reward, streak });
});

api.post('/run/recovery', async c => {
  const { userId } = context;
  if (!userId) return jsonError(c, 401, 'Log in to make your Hell Coffin selection.');
  const selection = bossRecoveryRequest(await c.req.json().catch(() => null));
  if (!selection) return jsonError(c, 400, 'Invalid Hell Coffin selection.');
  const result = await claimBossRecovery(userId, selection.runId, selection.cardId);
  return result ? c.json(result) : c.json({ status: 'error', message: 'That card is no longer available to recover.' }, 409);
});

// --- POST /api/admin/unit-stats ---
// Admin only: the server checks the viewer's username itself, so a
// non-admin calling this directly is refused.
api.post('/admin/unit-stats', async (c) => {
  if (!(await hasAdminTools(c))) return jsonError(c, 403, 'Admins only');
  const body: unknown = await c.req.json();
  if (!isSaveUnitStatsRequest(body)) return jsonError(c, 400, 'Invalid unit stats');
  try {
    const unitOverrides = await saveUnitOverride(body.heroId, body.override);
    return c.json<SaveUnitStatsResponse>({ type: 'unitStats', unitOverrides });
  } catch (error) {
    console.error('api/admin/unit-stats failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

// --- POST /api/share/score ---
// Posts the player's verified result as a comment from their own account,
// only after they tap "Comment my score". See core/scoreComments.ts.
api.post('/share/score', async (c) => {
  const { userId, postId } = context;
  const username = await reddit.getCurrentUsername();
  if (!userId || !username || !postId) return jsonError(c, 401, 'Log in to comment your score.');
  const body: unknown = await c.req.json().catch(() => null);
  const board = body && typeof body === 'object' && 'board' in body ? body.board : null;
  if (!isLeaderboardBoard(board)) return jsonError(c, 400, 'Unknown leaderboard.');
  const message = cleanShareMessage(body && typeof body === 'object' && 'message' in body ? body.message : '');

  try {
    const dailyKey = getCurrentPostDailyKey();
    const [best, rank, streak] = await Promise.all([
      getBestScore(dailyKey, username, board),
      getRank(dailyKey, username, board),
      getStreak(userId, getDailyKey()),
    ]);
    if (best === null) return jsonError(c, 400, 'Finish a run today to comment your score.');
    const summary = { board, dailyKey, best, rank, streak: streak.current };
    if (!(await claimShareSlot(summary, userId)))
      return jsonError(c, 429, `You can comment up to ${MAX_SHARES_PER_DAY} times a day.`);
    const permalink = await postScoreComment(postId, summary, message);
    return c.json<ShareScoreResponse>({ type: 'scoreComment', permalink });
  } catch (error) {
    console.error('api/share/score failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});

// --- GET /api/leaderboard ---
api.get('/leaderboard', async (c) => {
  try {
    const dailyKey = getCurrentPostDailyKey();
    const [entries, dailyRunEntries] = await Promise.all([
      getTopScores(dailyKey).then(withSnoovatars),
      getTopScores(dailyKey, 'dailyRun').then(withSnoovatars),
    ]);
    return c.json<LeaderboardResponse>({
      type: 'leaderboard',
      dailyKey,
      entries,
      dailyRunEntries,
    });
  } catch (error) {
    console.error('api/leaderboard failed', error);
    return jsonError(c, 500, toErrorMessage(error));
  }
});
