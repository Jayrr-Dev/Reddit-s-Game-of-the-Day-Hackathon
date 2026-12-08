import type { StarterName } from '../game/starters.ts';
// ===================================================================
// API CONTRACTS
// Request and response shapes for every /api route. The client and the
// server both import from here, so a change breaks the type check on
// both sides instead of failing at runtime.
// ===================================================================

import type { SinId } from '../game/secretEncounters.ts';
import type { ConquestVersion } from '../game/conquestAreas.ts';
import type { BossRecoveryOffer } from '../game/bossRecovery.ts';
import type { CardId } from '../game/cards.ts';
import type { CarryCard } from '../game/carryCards.ts';
import type { PandoraRunEffect } from '../game/pandora.ts';
import type { ShopReward, ShopOffer, ShopOfferId, ShopRingId, MysteryBoxId } from '../game/ringShop.ts';
import type { RunAction, RunStats } from '../game/run.ts';
import type { UnitStatOverride, UnitStatOverrides } from '../game/unitOverrides.ts';
import type { EndlessPayout } from '../game/endlessPayout.ts';

// --- SHARED SHAPES ---
/** A single row on the daily leaderboard. */
export type LeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
  /** The player's Snoovatar image on Reddit's CDN, when they have one. */
  avatarUrl?: string;
};

/** Which daily board a score belongs to: Daily Run counts waves, Story counts points. */
export type LeaderboardBoard = 'dailyRun' | 'story';

/** The player's streak: consecutive days played, ending today or yesterday. */
export type StreakSummary = {
  current: number;
  best: number;
};

// --- GET /api/init ---
export type InitResponse = {
  localPreview?: true;
  conquestEnabled?: boolean;
  /** Admin override for FEATURES.endlessRun (mode shown and playable). */
  endlessRun?: boolean;
  accountId?: string;
  appVersion?: string;
  lifetimeWins?: number;
  pandoraFreeDay?: string;
  xpStartWins?: number | undefined;
  bonusXp?: number | undefined;
  gold?: number;
  type: 'init';
  postId: string;
  dailyKey: string;
  username: string | null;
  bestScoreToday: number | null;
  streak: StreakSummary;
  /** True once the player has started today's ranked run. */
  hasStartedRankedRun: boolean;
  /** True when the viewer may edit unit stats (checked again on save). */
  isAdmin: boolean;
  /** Admin balance changes laid over the hero catalog. */
  unitOverrides: UnitStatOverrides;
};

// --- POST /api/admin/unit-stats ---
// Admin only. Saves one unit's stat override; null resets it to the catalog.
export type SaveUnitStatsRequest = {
  heroId: string;
  override: UnitStatOverride | null;
};

export type SaveUnitStatsResponse = {
  type: 'unitStats';
  unitOverrides: UnitStatOverrides;
};

// --- GET /api/profile ---
// The player's saved build, wins, and item bag.
export type ProfileResponse = {
  activeQuestlines?: import('../game/activeQuestlines.ts').ActiveQuestline[];
  /** Verified completed Story totals. No complete historical totals were available. */
  lifetimeStats?: import('../game/lifetimeStats.ts').LifetimeStats;
  build: import('../game/playerBuild.ts').PlayerBuild;
  wins: number;
  xpStartWins?: number | undefined;
  bonusXp?: number | undefined;
  /** Gold balance on the player account. */
  gold: number;
  shopRings: ShopRingId[];
  carryCards: CarryCard[];
  nextEffect?: PandoraRunEffect;
  pandoraFreeDay?: string;
  items: import('../game/items.ts').ItemBag;
  /** What the player has unlocked in runs (Illusion Training content). */
  unlocks: import('../game/unlocks.ts').Unlocks;
};

// --- POST /api/profile/use-item ---
// Spends one item from the player's bag. Admins use items for free.
export type UseItemRequest = { itemId: string };
export type UseItemResponse = {
  items: import('../game/items.ts').ItemBag;
  /** False when an admin used the item without spending it. */
  spent: boolean;
};

// --- POST /api/profile/discard-item ---
// The Inventory trash: destroys every copy of one item (UseItemRequest body).
export type DiscardItemResponse = { items: import('../game/items.ts').ItemBag };

// --- POST /api/profile/open-box ---
// Opens one Pandora's Box from the Inventory bag.
export type OpenBoxResponse = { reward: ShopReward; items: import('../game/items.ts').ItemBag; gold: number };

// --- POST /api/run/start ---
// Called when the player begins a run. The first run of the day is the
// ranked one; any later run is practice and never touches the board.
export type RingShopResponse = {
  appleQuest?: import('../game/ringShop.ts').AppleQuestStatus;
  offerDay: string;
  gold: number;
  offers: ShopOffer[];
  opened: MysteryBoxId[];
  collectedAll: boolean;
  testVisit?: string;
  testItems?: import('../game/items.ts').ItemBag;
  carryCards: CarryCard[];
  nextEffect?: PandoraRunEffect;
  imbueBought: boolean;
  tomeBought?: boolean;
  owned: ShopRingId[];
  /** Jewelry offers that can't be bought this stock; Common to Rare pieces can be bought again as copies. */
  soldOut: ShopRingId[];
};
export type BuyRingRequest = { ringId: ShopOfferId; offerDay: string; testVisit?: string; expectedFree?: true };
export type { ShopReward } from '../game/ringShop.ts';
export type BuyRingResponse = { status: 'bought' | 'owned' | 'short' | 'stale' | 'retry'; shop: RingShopResponse; reward?: ShopReward; paidGold?: number; items?: import('../game/items.ts').ItemBag };
export type RunProfile = { id: string; /** Set only on a ranked Daily run: the deck drafted for it. */ rankedDaily?: import('../game/rankedDailyRules.ts').RankedDaily; startingStashBoon?: true; startingTomes?: number; startingCapacity?: import('../game/capacityUpgrades.ts').CapacityTiers; storyStarter?: StarterName; spoilsFive?: true; defeatedSins?: SinId[]; wins: number; shopRings?: ShopRingId[]; pandoraEffect?: PandoraRunEffect; cardRules?: 1; progressionVersion?: 2; conquestVersion?: ConquestVersion; vigorVersion?: 1; xpStartWins?: number; bonusXp?: number; carriedCard?: CardId; carriedCards?: CardId[] };
export type StartRunResponse = {
  build?: import('../game/playerBuild.ts').PlayerBuild;
  profile?: RunProfile;
  type: 'runStart';
  isRanked: boolean;
};

// --- POST /api/run/finish ---
// The client sends its action log, not a score. The server replays the
// log with the shared engine and computes the score itself.
export type FinishRunRequest = {
  runId?: string;
  actions: RunAction[];
};

export type FinishRunResponse = {
  type: 'runFinish';
  bossRecovery?: BossRecoveryOffer;
  sealedHexCards?: CardId[];
  score: number;
  stats: RunStats;
  isRanked: boolean;
  bestScoreToday: number | null;
  rank: number | null;
  streak: StreakSummary;
};

// --- POST /api/endless/progress ---
/** Gold and XP banked so far, plus the streak after this play counts. */
export type EndlessProgressResponse = EndlessPayout & { streak: StreakSummary };

// --- POST /api/share/score ---
// The player chose "Comment my score". The server reads the verified best
// for the board itself; the client only sends the board and a message.
export type ShareScoreRequest = {
  board: LeaderboardBoard;
  message?: string;
};

export type ShareScoreResponse = {
  type: 'scoreComment';
  permalink: string;
};

/** True for a known board id. */
export const isLeaderboardBoard = (value: unknown): value is LeaderboardBoard =>
  value === 'dailyRun' || value === 'story';

// --- GET /api/leaderboard ---
export type LeaderboardResponse = {
  type: 'leaderboard';
  dailyKey: string;
  /** Story Mode board (points). */
  entries: LeaderboardEntry[];
  /** Daily Run board (waves cleared). */
  dailyRunEntries: LeaderboardEntry[];
};

// --- ERRORS ---
/** Every failed /api call returns this shape with a non-2xx status. */
export type ApiErrorResponse = {
  status: 'error';
  message: string;
};
