import { isLaterBalanceVersion } from '../src/shared/game/laterRegionBalance';
import { ENDLESS_BATTLE_VERSION } from '../src/shared/game/endless';
import { shinigamiAppleReceipt } from '../src/shared/game/shinigami';
import { AZRAELS_REMEMBRANCE } from '../src/shared/game/equipmentCatalog';
import { BATTLE_DROPS_CONQUEST_VERSION, issuedLocalRunVersion, LATEST_CONQUEST_VERSION, localRunId, VEILED_WILDS_BALANCE_VERSION, GLACIER_MARCH_BALANCE_VERSION, ENDURANCE_DRAW_CONQUEST_VERSION, SIX_CARD_DRAW_CONQUEST_VERSION, BOLT_RELOAD_CONQUEST_VERSION, RANGE_DAMAGE_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, PR_BATCH_CONQUEST_VERSION, NEXT_REGIONAL_CURIOS_CONQUEST_VERSION, REGIONAL_SLATE_CONQUEST_VERSION, CURIO_AMBUSH_CONQUEST_VERSION, MORAL_CURIOS_CONQUEST_VERSION, GLACIER_MATCH_GIRL_CONQUEST_VERSION, STORY_CURIO_PACT_CONQUEST_VERSION, STORY_CURIOS_CONQUEST_VERSION, CURIO_COOLDOWN_CONQUEST_VERSION, HOLLOW_WATCH_CONQUEST_VERSION, BLACKSMITH_EVENT_CONQUEST_VERSION, INN_DRINK_CONQUEST_VERSION, RUN_GEAR_QUEST_CONQUEST_VERSION, CAPACITY_GOALS_CONQUEST_VERSION, WORLD_CAPACITY_CONQUEST_VERSION, HELL_RETURN_CONQUEST_VERSION, TOME_SHOPS_CONQUEST_VERSION, ROAMING_SLOTH_CONQUEST_VERSION, PRIDE_RUSH_CONQUEST_VERSION, BASE_UNIT_STATS_CONQUEST_VERSION, ENERGY_ACCURACY_CONQUEST_VERSION, VACANT_CITY_BOSSES_CONQUEST_VERSION, GILTGATE_GRIFFON_CONQUEST_VERSION, DAWNFIRE_PRIDE_CONQUEST_VERSION, RED_TRAIL_CONQUEST_VERSION, EMBER_HEART_CONQUEST_VERSION, EVENT_RARITY_CONQUEST_VERSION, REGIONAL_MOVES_CONQUEST_VERSION } from '../src/shared/game/conquestAreas';
import { capacityTiersForBag, curioBagSnapshot, carrySlotsForBag } from '../src/shared/game/capacityUpgrades';
import { capacityQuestDrops } from '../src/shared/game/capacityQuests';
import { endlessDraftCardChoiceBonus } from '../src/shared/game/endless';
import { endlessRewardRequest, endlessXpCapForProfile, verifiedEndlessPayout, totalEndlessPayout, type EndlessRewardStart, type EndlessPayout } from '../src/shared/game/endlessPayout';
import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRequestListener } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono, type Context } from 'hono';
import type { Plugin } from 'vite';
import { canAccessStoryMode, DEFAULT_CONQUEST_ENABLED, isConquestFlag, isPlayerViewRequest, PLAYER_VIEW_HEADER } from '../src/shared/game/features';
import { defaultBuild, isPlayerBuild } from '../src/shared/game/playerBuild';
import { allowsSkillEdits, respecBuildSkills } from '../src/shared/game/skillRespec';
import { CLASS_SPOILS_CONQUEST_VERSION, CRIMSON_BLEED_CONQUEST_VERSION, HYBRID_FORMATION_CONQUEST_VERSION, MOMENTUM_STACK_CONQUEST_VERSION, HELL_DOUBLE_POOL_CONQUEST_VERSION, CONQUEST_VERSION, ELEMENTAL_HIT_CONQUEST_VERSION, GREED_REWARDS_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, HELL_RELICS_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, LOCAL_BRANCH_CONQUEST_VERSION, LOCAL_ROUTE_CONQUEST_VERSION, LOCAL_TACTICS_CONQUEST_VERSION, LOCAL_VILLAGE_CONQUEST_VERSION, OUTDOOR_ROUTE_CONQUEST_VERSION, VAULT_CACHE_CONQUEST_VERSION } from '../src/shared/game/conquestAreas';
import { trainingRingProgress } from '../src/shared/game/character';
import { hexBoxLogAllowed, pendingHexSeal, releaseHexCard, reserveHexCard, type HexBoxApproval } from '../src/shared/game/hexBox';
import { storyCurioWorldItemReceipts } from '../src/shared/game/storyCurioWorldItems';
import { HEX_BOX, isItemBag, itemQuantity, RESPEC_ITEM, spendItem, startingBag } from '../src/shared/game/items';
import { bossRecoveryDeck, bossRecoveryRequest, isBossRecoveryRunId, prepareBossRecovery, selectBossRecovery } from '../src/shared/game/bossRecovery';
import { isActiveCard } from '../src/shared/game/cardAvailability';
import { isCardId } from '../src/shared/game/cards';
import { creditTome, isAppleQuestStage, rollMetatronAppleQuest, completeMetatronAppleQuest, allShopJewelryOwned, soldOutJewelry, assignPandoraEffect, isShopOfferId, pandoraStock, pendingPandoraEffect, quoteShopPurchase, readShopWallet, recoverCardFromHell, selectCarryCards, shopCarryUnavailable, shopGoldBalance, shopRingIds } from '../src/shared/game/ringShop';
import { metatronActiveQuestlines } from '../src/shared/game/activeQuestlines';
import { availableCarryCards, consumeAlbumUtilities } from '../src/shared/game/carryCards';
import { canOpenHexBox, computeScore, createRun, isRunAction, isRunOver, replayRun, runReducer, type RunAction } from '../src/shared/game/run';
import { creditBattleJewelry, victoryJewelryDrops } from '../src/shared/game/battleJewelry';
import { victoryItemReceipts } from '../src/shared/game/gold';
import { addStoryRunToLifetimeStats, countsForLifetimeStats, isLifetimeStats } from '../src/shared/game/lifetimeStats';
import { EMPTY_UNLOCKS } from '../src/shared/game/unlocks';
import type { BuyRingResponse, RunProfile, FinishRunResponse, InitResponse, LeaderboardResponse, ProfileResponse, RingShopResponse, StartRunResponse } from '../src/shared/types/api';
import { localPreviewStateFile, openLocalPreviewState, type LocalPreviewStateStore } from './local-preview-state';
import { restoredPreviewRecovery } from '../src/shared/game/previewRunRecovery';
import { getDailyKey } from '../src/shared/utils/dailyKey';

// --- LOCAL FIXTURES ---

const ACCOUNT = 'local-preview';
const STREAK = { current: 0, best: 0 };
/** Sample rows so the leaderboard sheets have something to lay out locally. */
const sampleBoard = (scores: number[]) =>
  scores.map((score, index) => ({ rank: index + 1, username: index === 1 ? 'Local Preview' : `sample_villain_${index + 1}`, score,
    // Every other row has a stand-in Snoovatar; the rest show the initial fallback.
    ...(index % 2 === 0 && { avatarUrl: '/snoo.webp' }) }));
const SAMPLE_DAILY_RUN_BOARD = sampleBoard([31, 24, 19, 12, 9, 4]);
const SAMPLE_STORY_BOARD = sampleBoard([4820, 3610, 2250]);
const BRANCH_RUN_PREFIX = 'local-tactics-v52:';
const PRE_REGIONAL_MOVES_RUN_PREFIX = 'local-tactics-v21:';
const isLoopback = (host: string | undefined) => host === 'localhost' || host === '127.0.0.1' ||
  host === '::1' || host === '[::1]' || host === '::ffff:127.0.0.1';
const localhostRequest = (c: Context) => {
  const url = new URL(c.req.url);
  const origin = c.req.header('origin');
  return isLoopback(url.hostname) && isLoopback(getConnInfo(c).remote.address) &&
    (!origin || origin === url.origin);
};
const actionDigest = (actions: readonly RunAction[]) => createHash('sha256').update(JSON.stringify(actions)).digest('hex');

/** Serve an isolated test profile while keeping production Devvit routes out of the preview. */
export function localPreview(): Plugin {
  const api = new Hono().basePath('/api');
  const day = getDailyKey();
  let conquestEnabled = DEFAULT_CONQUEST_ENABLED;
  const isAdmin = process.env.VILLAIN_RUN_PREVIEW_PLAYER !== '1';
  const hasAdminTools = (c: Context) => isAdmin && !isPlayerViewRequest(c.req.header(PLAYER_VIEW_HEADER));
  const skillFixture = process.env.VILLAIN_RUN_PREVIEW_SKILLS === '1';
  let profile: ProfileResponse = {
    build: skillFixture ? { ...defaultBuild(), character: [{ type: 'buySkill', pick: { branch: 0, tier: 0, slot: 0 } }] } : defaultBuild(),
    ...(skillFixture && { bonusXp: 12000 }),
    wins: 0,
    gold: 1000,
    shopRings: [],
    carryCards: [],
    items: startingBag(),
    unlocks: EMPTY_UNLOCKS,
  };
  // Opt-in isolated checkout fixture for exercising the real purchase response in a browser.
  const questFixture = process.env.VILLAIN_RUN_PREVIEW_QUEST_PURCHASE;
  const fixtureSpend = questFixture === 'realm' ? 2000 : questFixture === 'apple' ? 1000 : 0;
  let wallet = fixtureSpend ? readShopWallet(JSON.stringify({
    items: {}, boxes: {}, ...(questFixture === 'realm' && { appleQuest: 'first-completed' }),
    events: Object.fromEntries(Array.from({ length: fixtureSpend / 100 }, (_, i) => [
      '2026-01-' + String(i + 1).padStart(2, '0') + ':mystery-box-5', { kind: 'gold', change: 0 },
    ])),
  })) : readShopWallet();
  const localBaselines = new Map<string, RunProfile & { albumReceipts?: string[] }>();
  const hexBoxApprovals = new Map<string, HexBoxApproval>();
  const worldPrizes = new Set<string>();
  const finishedRuns = new Set<string>();
  const restoredRecoveryReceipts = new Set<string>();
  const countedLifetimeRuns = new Set<string>();
  let localGold = 1000 + fixtureSpend;
  const endlessRuns = new Map<string, EndlessRewardStart>();
  const endlessPaid = new Map<string, EndlessPayout>();
  let localRemembrance = false;

  // One transaction preserves the displayed profile plus the wallet, approved
  // starts and dedupe receipts that make those rewards replay-safe.
  const capture = () => ({
    profile, wallet, localGold, localRemembrance, conquestEnabled,
    localBaselines: [...localBaselines], hexBoxApprovals: [...hexBoxApprovals],
    worldPrizes: [...worldPrizes], finishedRuns: [...finishedRuns],
    restoredRecoveryReceipts: [...restoredRecoveryReceipts], countedLifetimeRuns: [...countedLifetimeRuns],
    endlessRuns: [...endlessRuns], endlessPaid: [...endlessPaid],
  });
  type Snapshot = ReturnType<typeof capture>;
  let stateStore: LocalPreviewStateStore<Snapshot> | undefined;
  let pendingWrite = Promise.resolve();
  const restore = (saved: Snapshot) => {
    profile = saved.profile;
    wallet = saved.wallet;
    localGold = saved.localGold;
    localRemembrance = saved.localRemembrance;
    conquestEnabled = saved.conquestEnabled;
    const resetMap = <T,>(target: Map<string, T>, values: [string, T][]) => {
      target.clear();
      for (const [key, value] of values) target.set(key, value);
    };
    const resetSet = (target: Set<string>, values: string[]) => {
      target.clear();
      for (const value of values) target.add(value);
    };
    resetMap(localBaselines, saved.localBaselines);
    resetMap(hexBoxApprovals, saved.hexBoxApprovals);
    resetMap(endlessRuns, saved.endlessRuns);
    resetMap(endlessPaid, saved.endlessPaid);
    resetSet(worldPrizes, saved.worldPrizes);
    resetSet(finishedRuns, saved.finishedRuns);
    resetSet(restoredRecoveryReceipts, saved.restoredRecoveryReceipts);
    resetSet(countedLifetimeRuns, saved.countedLifetimeRuns);
  };
  const counts = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
  const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
  const records = (value: unknown) => Array.isArray(value) && value.every(entry =>
    Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' && object(entry[1]));
  const stringList = (value: unknown) => Array.isArray(value) && value.every(entry => typeof entry === 'string');
  const decodeSnapshot = (raw: unknown): Snapshot | undefined => {
    if (!object(raw) || !counts(raw.localGold) || typeof raw.conquestEnabled !== 'boolean' ||
        typeof raw.localRemembrance !== 'boolean' || !object(raw.profile) || !isPlayerBuild(raw.profile.build) ||
        !counts(raw.profile.wins) || !counts(raw.profile.gold) || !isItemBag(raw.profile.items) ||
        !object(raw.profile.unlocks) || !stringList(raw.profile.shopRings) || !Array.isArray(raw.profile.carryCards) ||
        (raw.profile.bonusXp !== undefined && !counts(raw.profile.bonusXp)) ||
        (raw.profile.xpStartWins !== undefined && !counts(raw.profile.xpStartWins)) ||
        (raw.profile.lifetimeStats !== undefined && !isLifetimeStats(raw.profile.lifetimeStats)) ||
        !object(raw.wallet) || !isItemBag(raw.wallet.items) || !object(raw.wallet.boxes) ||
        !records(raw.localBaselines) || !records(raw.hexBoxApprovals) || !records(raw.endlessRuns) ||
        !records(raw.endlessPaid) || !stringList(raw.worldPrizes) || !stringList(raw.finishedRuns) ||
        !stringList(raw.restoredRecoveryReceipts) || !stringList(raw.countedLifetimeRuns)) return;
    // The checksummed snapshot is emitted only by this local middleware.
    return raw as Snapshot;
  };
  const configureState = (port: number | undefined, host: string | boolean | undefined) => {
    const file = localPreviewStateFile(port, process.env);
    if (!file || !port) return;
    if (host !== undefined && (typeof host !== 'string' || !isLoopback(host))) {
      throw new Error('Persistent Villain Run preview state requires a loopback host.');
    }
    stateStore = openLocalPreviewState(file, port, decodeSnapshot);
    if (stateStore.saved) restore(stateStore.saved);
  };
  api.use('*', async (c, next) => {
    const store = stateStore;
    if (!store || c.req.path.startsWith('/api/telemetry/')) return next();
    if (c.req.method !== 'POST') {
      await pendingWrite;
      return next();
    }
    const previousWrite = pendingWrite;
    let release: () => void = () => {};
    pendingWrite = new Promise<void>(resolve => { release = resolve; });
    await previousWrite;
    const previousState = capture();
    try {
      await next();
      if (c.res.ok) store.save(capture(), previousState);
      else restore(previousState);
    } catch (error) {
      restore(previousState);
      console.error('Villain Run local preview state could not be saved.', error);
      c.res = c.json({ status: 'error', message: 'Local progress could not be saved. No change was applied.' }, 507);
    } finally {
      release();
    }
  });
  const snapshot = (): RingShopResponse => {
    const nextEffect = pendingPandoraEffect(wallet);
    const { offers, opened } = pandoraStock(day, wallet, true, day);
    const card = offers.find(offer => offer.slot === 'card');
    return {
      ...(wallet.appleQuest && { appleQuest: wallet.appleQuest }),
      offerDay: day, gold: shopGoldBalance(localGold, wallet), offers, opened,
      collectedAll: allShopJewelryOwned(wallet.items), carryCards: availableCarryCards(wallet.carry),
      tomeBought: wallet.tomePurchases?.[day] !== undefined,
      imbueBought: shopCarryUnavailable(wallet, day, card?.cardId), owned: shopRingIds([...Object.keys(wallet.items), ...(localRemembrance ? [AZRAELS_REMEMBRANCE] : [])]), soldOut: soldOutJewelry(wallet, day, offers),
      ...(nextEffect && { nextEffect }),
    };
  };
  api.get('/init', c => c.json<InitResponse>({
    type: 'init',
    accountId: ACCOUNT,
    localPreview: true,
    conquestEnabled,
    postId: ACCOUNT,
    dailyKey: day,
    username: 'Local Preview',
    bestScoreToday: null,
    streak: STREAK,
    hasStartedRankedRun: false,
    isAdmin,
    unitOverrides: {},
    gold: snapshot().gold,
  }));
  api.get('/leaderboard', c => c.json<LeaderboardResponse>({ type: 'leaderboard', dailyKey: day, entries: SAMPLE_STORY_BOARD, dailyRunEntries: SAMPLE_DAILY_RUN_BOARD }));
  api.get('/profile', c => {
    const { gold, owned: shopRings, carryCards, nextEffect } = snapshot();
    return c.json<ProfileResponse>({ ...profile, gold, shopRings, carryCards, activeQuestlines: metatronActiveQuestlines(wallet.appleQuest), ...(nextEffect && { nextEffect }) });
  });
  api.post('/profile', async c => {
    const build: unknown = await c.req.json();
    if (!isPlayerBuild(build)) return c.json({ status: 'error', message: 'Invalid character build.' }, 400);
    if (!allowsSkillEdits(profile.build, build)) return c.json({ error: 'Reopen Profile to load your current skills.' }, 400);
    profile = { ...profile, build };
    return c.json({ saved: true });
  });
  api.post('/profile/respec-skills', async c => {
    const build: unknown = await c.req.json().catch(() => null);
    if (!isPlayerBuild(build)) return c.json({ error: 'Invalid character build.' }, 400);
    if (!allowsSkillEdits(profile.build, build)) return c.json({ error: 'Reopen Profile to load your current skills.' }, 400);
    const current = build.character.reduce(runReducer, createRun(day, undefined, 0, profile.wins, snapshot().owned,
      undefined, undefined, undefined, false, undefined, profile.xpStartWins, false, profile.bonusXp));
    const result = respecBuildSkills(build, profile.items ?? startingBag(), current.character);
    if (result.status !== 'respec') return c.json({ error: result.status === 'empty' ? 'There are no skills to refund.' : 'A Tome of Regret is required.' }, 400);
    profile = { ...profile, build: result.build, items: result.items };
    return c.json({ build: result.build, items: result.items });
  });
  api.get('/shop/rings', c => c.json(snapshot()));
  api.post('/shop/apple-quest/complete', async c => {
    const body: unknown = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object' || !('stage' in body) || !isAppleQuestStage(body.stage))
      return c.json({ error: 'Choose an active Apple quest.' }, 400);
    const result = completeMetatronAppleQuest(wallet, profile.items ?? {}, body.stage);
    if (!result) return c.json({ error: 'No active quest or not enough Apples.' }, 400);
    wallet = result.wallet;
    profile = { ...profile, items: result.items };
    return c.json({ items: result.items, cardId: result.cardId });
  });
  api.post('/shop/rings/buy', async c => {
    const data: unknown = await c.req.json().catch(() => null);
    if (!data || typeof data !== 'object' || !('ringId' in data) || !isShopOfferId(data.ringId))
      return c.json({ status: 'error', message: 'Invalid jewelry offer.' }, 400);
    const shop = snapshot();
    if (!('offerDay' in data) || data.offerDay !== day) return c.json<BuyRingResponse>({ status: 'stale', shop });
    const offer = shop.offers.find(entry => entry.id === data.ringId);
    if (!offer) return c.json<BuyRingResponse>({ status: 'stale', shop });
    const entropy = fixtureSpend && offer.price > 0 ?
      Array.from({ length: 100 }, (_, i) => 'apple-quest-fixture-' + i)
        .find(seed => rollMetatronAppleQuest(wallet, offer.price, seed).appleQuest !== wallet.appleQuest) ?? crypto.randomUUID() : crypto.randomUUID();
    const purchase = quoteShopPurchase(localGold, wallet, offer, day, entropy);
    if (purchase.status !== 'buy') return c.json<BuyRingResponse>({ status: purchase.status, shop });
    wallet = rollMetatronAppleQuest(purchase.next, offer.price, entropy);
    const items = offer.slot === 'world' || ('reward' in purchase && purchase.reward?.kind === 'world')
      ? creditTome(profile.items ?? startingBag()) : undefined;
    if (items) profile = { ...profile, items };
    return c.json<BuyRingResponse>({
      status: 'bought', paidGold: offer.price, ...(items && { items }), shop: snapshot(), ...('reward' in purchase && purchase.reward && { reward: purchase.reward }),
    });
  });
  api.post('/admin/feature-flags', async c => {
    if (!hasAdminTools(c)) return c.json({ status: 'error', message: 'Admins only' }, 403);
    const flags: unknown = await c.req.json().catch(() => null);
    if (!isConquestFlag(flags)) return c.json({ status: 'error', message: 'Invalid feature flag' }, 400);
    conquestEnabled = flags.conquestEnabled;
    return c.json({ conquestEnabled });
  });
  api.post('/endless/start', async c => {
    const input: unknown = await c.req.json().catch(() => null);
    if (!input || typeof input !== 'object' || !('number' in input) || typeof input.number !== 'number' ||
        !Number.isSafeInteger(input.number) || input.number < 1)
      return c.json({ status: 'error', message: 'Invalid Endless draft.' }, 400);
    const base = { wins: profile.wins, xpStartWins: profile.xpStartWins, bonusXp: profile.bonusXp,
      shopRings: snapshot().owned, rings: trainingRingProgress(), edits: profile.build.character };
    const cardChoiceBonus = endlessDraftCardChoiceBonus(day, base);
    const start: EndlessRewardStart = { runId: crypto.randomUUID(), day, number: input.number, profile: base, battleVersion: ENDLESS_BATTLE_VERSION, xpCap: endlessXpCapForProfile(base),
      ...(cardChoiceBonus && { cardChoiceBonus }) };
    endlessRuns.set(start.runId, start);
    return c.json(start);
  });
  api.post('/endless/progress', async c => {
    const claim = endlessRewardRequest(await c.req.json().catch(() => null));
    const start = claim && endlessRuns.get(claim.runId);
    const awards = claim && start && verifiedEndlessPayout(start, claim);
    if (!start || !awards) return c.json({ status: 'error', message: 'Could not verify Endless progress.' }, 400);
    const total = totalEndlessPayout(awards);
    const previous = endlessPaid.get(start.runId) ?? { gold: 0, xp: 0 };
    localGold += Math.max(0, total.gold - previous.gold);
    profile = { ...profile, bonusXp: (profile.bonusXp ?? 0) + Math.max(0, total.xp - previous.xp) };
    const paid = { gold: Math.max(total.gold, previous.gold), xp: Math.max(total.xp, previous.xp) };
    endlessPaid.set(start.runId, paid);
    return c.json({ ...paid, streak: STREAK });
  });
  api.post('/run/start', async c => {
    if (!canAccessStoryMode(conquestEnabled, hasAdminTools(c))) return c.json({ status: 'error', message: 'Story Mode is locked.' }, 403);
    const data: unknown = await c.req.json();
    const selection = data && typeof data === 'object' && 'bringCards' in data && Array.isArray(data.bringCards)
      ? data.bringCards.filter((id): id is string => typeof id === 'string') : [];
    if (selection.length > carrySlotsForBag(profile.items ?? startingBag()))
      return c.json({ status: 'error', message: 'Too many cards for this Bag.' }, 400);
    const carriedCards = selection.every(isCardId) ? selection : (selectCarryCards(wallet, selection, carrySlotsForBag(profile.items ?? startingBag())) ?? []);
    if (carriedCards.some(card => !isActiveCard(card))) return c.json({ status: 'error', message: 'Traps are temporarily unavailable.' }, 400);
    const id = localRunId(LATEST_CONQUEST_VERSION, crypto.randomUUID());
    const effect = assignPandoraEffect(wallet, id);
    if (effect) wallet = effect.wallet;
    const baseline: RunProfile = {
      id, wins: profile.wins, ...(profile.bonusXp !== undefined && { bonusXp: profile.bonusXp }), startingTomes: itemQuantity(profile.items ?? startingBag(), RESPEC_ITEM), startingCapacity: capacityTiersForBag(profile.items ?? startingBag(), metatronActiveQuestlines(wallet.appleQuest).length, profile.unlocks?.killedUnits, curioBagSnapshot(profile.items ?? startingBag(), availableCarryCards(wallet.carry), profile.build.bag)), cardRules: 1, progressionVersion: 2, conquestVersion: LATEST_CONQUEST_VERSION,
      vigorVersion: 1, shopRings: snapshot().owned, carriedCards, ...(effect && { pandoraEffect: effect.effect }),
    };
    localBaselines.set(id, { ...baseline, ...(!selection.every(isCardId) && carriedCards.length === selection.length && { albumReceipts: selection }) });
    return c.json<StartRunResponse>({ type: 'runStart', isRanked: false, build: profile.build, profile: baseline });
  });
  const localRun = (runId: string, actions: readonly RunAction[]) => {
    const laterVersion = Number(/^local-tactics-v(\d+):/.exec(runId)?.[1]);
    const version = issuedLocalRunVersion(runId)
      ?? (isLaterBalanceVersion(laterVersion) ? laterVersion
      : runId.startsWith('local-tactics-v67:') ? VEILED_WILDS_BALANCE_VERSION
      : runId.startsWith('local-tactics-v66:') ? GLACIER_MARCH_BALANCE_VERSION
      : runId.startsWith('local-tactics-v57:') ? ENDURANCE_DRAW_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v56:') ? SIX_CARD_DRAW_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v55:') ? BOLT_RELOAD_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v54:') ? RANGE_DAMAGE_CONQUEST_VERSION
      : runId.startsWith(BRANCH_RUN_PREFIX) ? STORY_POLISH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v51:') ? PR_BATCH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v50:') ? NEXT_REGIONAL_CURIOS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v49:') ? REGIONAL_SLATE_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v48:') ? CURIO_AMBUSH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v47:') ? MORAL_CURIOS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v46:') ? GLACIER_MATCH_GIRL_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v45:') ? STORY_CURIO_PACT_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v44:') ? STORY_CURIOS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v41:') ? CURIO_COOLDOWN_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v40:') ? HOLLOW_WATCH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v39:') ? BLACKSMITH_EVENT_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v38:') ? INN_DRINK_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v37:') ? RUN_GEAR_QUEST_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v36:') ? CAPACITY_GOALS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v35:') ? WORLD_CAPACITY_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v34:') ? HELL_RETURN_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v33:') ? TOME_SHOPS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v32:') ? ROAMING_SLOTH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v31:') ? PRIDE_RUSH_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v30:') ? VACANT_CITY_BOSSES_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v29:') ? GILTGATE_GRIFFON_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v28:') ? DAWNFIRE_PRIDE_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v27:') ? RED_TRAIL_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v26:') ? EMBER_HEART_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v25:') ? EVENT_RARITY_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v24:') ? BASE_UNIT_STATS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v23:') ? ENERGY_ACCURACY_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v22:') ? REGIONAL_MOVES_CONQUEST_VERSION
      : runId.startsWith(PRE_REGIONAL_MOVES_RUN_PREFIX) ? MOMENTUM_STACK_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v20:') ? HYBRID_FORMATION_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v19:') ? CRIMSON_BLEED_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v18:') ? CLASS_SPOILS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v17:') ? HELL_DOUBLE_POOL_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v16:') ? HELL_RELICS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v15:') ? GREED_REWARDS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v14:') ? HELL_GIFTS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v13:') ? MAP_VISITS_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v12:') ? ELEMENTAL_HIT_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v11:') ? OUTDOOR_ROUTE_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v10:') ? VAULT_CACHE_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v9:') ? LOCAL_VILLAGE_CONQUEST_VERSION
      : runId.startsWith('local-tactics-v8:') ? LOCAL_TACTICS_CONQUEST_VERSION
      : runId.startsWith('local-routes-v7:') ? LOCAL_ROUTE_CONQUEST_VERSION
      : runId.startsWith('local-branches-v6:') ? LOCAL_BRANCH_CONQUEST_VERSION : CONQUEST_VERSION);
    const baseline = localBaselines.get(runId);
    return replayRun(day, actions, trainingRingProgress(), 0, baseline?.wins ?? profile.wins,
      baseline?.shopRings ?? [], baseline?.pandoraEffect, 1, baseline?.carriedCards, false, version, 0, false, baseline?.bonusXp ?? 0, [], true, false, runId, baseline?.startingTomes, baseline?.startingCapacity);
  };
  const localLog = (data: unknown) => data && typeof data === 'object' &&
    'actions' in data && Array.isArray(data.actions) && data.actions.every(isRunAction)
    ? { runId: 'runId' in data && typeof data.runId === 'string' ? data.runId : '', actions: data.actions as RunAction[] } : undefined;
  const creditWorldItems = (runId: string, run: ReturnType<typeof localRun>) => {
    const baseline = localBaselines.get(runId);
    if (!baseline) return;
    if (run.transformedIronRing) localRemembrance = true;
    if (run.capacitySeenUnits?.length) {
      const saved = profile.unlocks ?? EMPTY_UNLOCKS;
      profile = { ...profile, unlocks: { ...saved, killedUnits: [...new Set([...saved.killedUnits, ...run.capacitySeenUnits])] } };
    }
    const carry = consumeAlbumUtilities(wallet.carry, baseline.albumReceipts ?? [], run.consumedAlbumUtilitySlots ?? [], (run.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION);
    if (carry && carry !== wallet.carry) wallet = { ...wallet, carry };
    const risingBattleDrops = (run.conquestVersion ?? 0) >= BATTLE_DROPS_CONQUEST_VERSION;
    if (risingBattleDrops) wallet = creditBattleJewelry(wallet, victoryJewelryDrops(runId, run.goldVictories)) ?? wallet;
    const grants: { id: string; item: import('../src/shared/game/items').ItemId; quantity?: number }[] = [
      ...victoryItemReceipts(runId, run.goldVictories, risingBattleDrops),
      ...(run.shinigamiTradedApple ? [shinigamiAppleReceipt(runId)] : []),
      ...capacityQuestDrops(run),
      ...storyCurioWorldItemReceipts(runId, run),
      ...(run.foundHexBox ? [{ id: runId + ':hex-box-event', item: HEX_BOX } as const] : []),
      ...(run.worldShopPurchases ?? []).map((item, index) => ({ id: runId + ':world-shop:' + index, item })),
    ];
    for (const { id, item, quantity } of grants) {
      if (worldPrizes.has(id)) continue;
      worldPrizes.add(id);
      const items = profile.items ?? {};
      profile = { ...profile, items: { ...items, [item]: itemQuantity(items, item) + (quantity ?? 1) } };
    }
  };
  api.post('/run/progress', async c => {
    const log = localLog(await c.req.json().catch(() => null));
    if (!log || !hexBoxLogAllowed(log.actions, hexBoxApprovals.get(log.runId), actionDigest))
      return c.json({ status: 'error', message: 'Invalid run log.' }, 400);
    creditWorldItems(log.runId, localRun(log.runId, log.actions));
    const sealAction = pendingHexSeal(log.actions, hexBoxApprovals.get(log.runId), actionDigest);
    return c.json({ saved: true, ...(sealAction && { sealAction }) });
  });
  api.post('/run/hex-box', async c => {
    const input: unknown = await c.req.json().catch(() => null);
    const log = localLog(input);
    const index = input && typeof input === 'object' && 'index' in input && typeof input.index === 'number' ? input.index : -1;
    if (!log || !localBaselines.has(log.runId) || !Number.isSafeInteger(index) || index < 0 ||
      !hexBoxLogAllowed(log.actions, hexBoxApprovals.get(log.runId), actionDigest))
      return c.json({ status: 'error', message: 'Invalid Hex Box selection.' }, 400);
    const run = localRun(log.runId, log.actions);
    const card = run.deck[index];
    const receipt = log.runId.slice(log.runId.indexOf(':') + 1);
    if (!card || !canOpenHexBox(run, index) || !isBossRecoveryRunId(receipt))
      return c.json({ status: 'error', message: 'Seal one eligible card from the story map or camp. Gifts from Hell stay in this run.' }, 400);
    creditWorldItems(log.runId, run);
    const action = { type: 'sealHexBox', index } as const;
    const approval = { index, actionCount: log.actions.length, digest: actionDigest(log.actions) };
    const previous = hexBoxApprovals.get(log.runId);
    if (previous?.digest === approval.digest && previous.index === index)
      return c.json({ action, count: itemQuantity(profile.items ?? {}, HEX_BOX) });
    const items = spendItem(profile.items ?? {}, HEX_BOX);
    const reserved = reserveHexCard(wallet, receipt, card);
    if (finishedRuns.has(log.runId) || previous || !items || !reserved)
      return c.json({ status: 'error', message: 'No Hex Box available, or the Album already has two copies of that card.' }, 400);
    hexBoxApprovals.set(log.runId, approval);
    profile = { ...profile, items };
    wallet = reserved;
    return c.json({ action, count: itemQuantity(items, HEX_BOX) });
  });
  api.post('/run/finish', async c => {
    const data: unknown = await c.req.json().catch(() => null);
    const log = localLog(data);
    const runId = log?.runId ?? '';
    const actions = log?.actions ?? [];
    if (!hexBoxLogAllowed(actions, hexBoxApprovals.get(runId), actionDigest, true))
      return c.json({ status: 'error', message: 'Invalid sealed-card play log.' }, 400);
    const baseline = localBaselines.get(runId);
    if (!baseline && log && data && typeof data === 'object' && 'localRecovery' in data && localhostRequest(c)) {
      const restored = restoredPreviewRecovery(day, runId, data.localRecovery, actions);
      if (restored) {
        const { run, receipt, deck } = restored;
        const result = prepareBossRecovery(wallet, receipt, deck, crypto.randomUUID(), true);
        wallet = result.next ?? wallet;
        if (result.offer) restoredRecoveryReceipts.add(receipt);
        return c.json<FinishRunResponse>({
          type: 'runFinish',
          ...(result.offer && { bossRecovery: result.offer }),
          score: computeScore(run.stats), stats: run.stats, isRanked: false,
          bestScoreToday: null, rank: null, streak: STREAK,
        });
      }
    }
    const run = localRun(runId, actions);
    creditWorldItems(runId, run);
    const { stats } = run;
    const receipt = runId.slice(runId.indexOf(':') + 1);
    if (baseline && isRunOver(run)) finishedRuns.add(runId);
    if (baseline && countsForLifetimeStats(run) && !countedLifetimeRuns.has(runId)) {
      countedLifetimeRuns.add(runId);
      profile = { ...profile, lifetimeStats: addStoryRunToLifetimeStats(profile.lifetimeStats, stats, getDailyKey()) };
    }
    if (baseline && isRunOver(run) && run.sealedHexCard && isBossRecoveryRunId(receipt))
      wallet = releaseHexCard(wallet, receipt, run.sealedHexCard) ?? wallet;
    let bossRecovery: FinishRunResponse['bossRecovery'];
    if (baseline && isBossRecoveryRunId(receipt) && isRunOver(run)) {
      if (run.phase.kind === 'fallen' && run.phase.battlefield && run.promisedToGreed)
        wallet = recoverCardFromHell(wallet, receipt, run.promisedToGreed) ?? wallet;
      const deck = bossRecoveryDeck(run);
      if (deck) {
        const result = prepareBossRecovery(wallet, receipt, deck, crypto.randomUUID(), (run.conquestVersion ?? 0) >= HELL_RETURN_CONQUEST_VERSION);
        wallet = result.next ?? wallet;
        bossRecovery = result.offer;
      }
    }
    return c.json<FinishRunResponse>({
      ...(bossRecovery && { bossRecovery }),
      ...(run.sealedHexCard && { sealedHexCard: run.sealedHexCard }),
      type: 'runFinish',
      score: computeScore(stats),
      stats,
      isRanked: false,
      bestScoreToday: null,
      rank: null,
      streak: STREAK,
    });
  });
  api.post('/run/recovery', async c => {
    const selection = bossRecoveryRequest(await c.req.json().catch(() => null));
    if (!selection || (restoredRecoveryReceipts.has(selection.runId) && !localhostRequest(c)))
      return c.json({ status: 'error', message: 'Invalid Album selection.' }, 400);
    const result = selectBossRecovery(wallet, selection.runId, selection.cardId);
    if (!result) return c.json({ status: 'error', message: 'That card is no longer available to recover.' }, 409);
    wallet = result.next ?? wallet;
    return c.json({ cardId: result.cardId });
  });
  api.post('/telemetry/*', c => c.json({}));
  api.all('*', c => c.json({ status: 'error', message: 'This action needs the Reddit playtest.' }, 501));

  const handle = getRequestListener(api.fetch, { overrideGlobalObjects: false });
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url === '/') {
      res.writeHead(302, { Location: '/game.html' });
      return res.end();
    }
    if (req.url?.startsWith('/api/')) return void handle(req, res);
    next();
  };
  return {
    name: 'villain-run-local-preview',
    apply: 'serve',
    configureServer(server) { configureState(server.config.server.port, server.config.server.host); server.middlewares.use(middleware); },
    configurePreviewServer(server) { configureState(server.config.preview.port, server.config.preview.host); server.middlewares.use(middleware); },
  };
}
