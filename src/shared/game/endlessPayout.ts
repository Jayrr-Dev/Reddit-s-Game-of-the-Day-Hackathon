import { GUARD_EXPANSION_ENDLESS_VERSION } from './guardExpansionAvailability.ts';
import { endlessDraftOffers, endlessDraftSize, isDraftSize, pendingDraftPandora, pendingDraftPower, refreshEndlessDraft, rerollDraftPower, type EndlessDraft } from './endlessDraft.ts';
import { validPowerTargets, powerTargetCount } from './borrowedDeckEdits.ts';
import { CLASS_POOL_OFFER_ENDLESS_VERSION, createEndless, draftBorrowedOffers, draftPowerTargets, isEndlessBattleVersion, STARTERS_APART_ENDLESS_VERSION, VITAL_POWERS_ENDLESS_VERSION, WILD_IMBUE_ENDLESS_VERSION, endlessClearedWaves, reduceEndless, withDraftBorrowedPowers, type EndlessProfile } from './endless.ts';
import { LEVEL_CAP, progressionFromWins, xpToNextLevel } from './character.ts';
import { goldRewardFor } from './gold.ts';
import { MAX_RUN_ACTIONS, XP_PER_VICTORY } from './rules.ts';
import { isRunAction } from './run.ts';

export const ENDLESS_GOLD_CAP = 150;
export const ENDLESS_XP_CAP = 300;
const XP_PER_ENDLESS_WAVE = XP_PER_VICTORY / 2;

/** Keep the cap worth about the same share of a level across the existing XP curve. */
export function endlessXpCapAtLevel(level: number): number {
  const step = Math.min(LEVEL_CAP - 1, Math.max(1, Math.floor(level)));
  return Math.round(ENDLESS_XP_CAP * xpToNextLevel(step, false, true) / xpToNextLevel(1, false, true));
}

/** Snapshot the actual saved account level at the beginning of a draft. */
export function endlessXpCapForProfile(profile: EndlessProfile): number {
  return endlessXpCapAtLevel(progressionFromWins(profile.wins, false, profile.xpStartWins, profile.bonusXp).level);
}

/** Older baselines and local saves used the fixed Level 1 limit. */
export function readEndlessXpCap(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= ENDLESS_XP_CAP ? value : undefined;
}

export type EndlessDraftMove =
  /** The first pick chooses the class and, optionally, a 10-card draft. */
  | { type: 'pick'; index: number; at: number; size?: import('./endlessDraft.ts').DraftSize }
  | { type: 'refresh' }
  | { type: 'draftPandora'; choice: 'reveal' | 'defer' | 'continue' }
  | { type: 'draftPower'; stage: 10 | 20; index: number; targets?: number[] }
  /** Spends a shared refresh token on new Borrowed Power offers. */
  | { type: 'rerollPower' };

export type EndlessPayout = { gold: number; xp: number };
export const totalEndlessPayout = (awards: readonly EndlessPayout[]): EndlessPayout =>
  awards.reduce((total, award) => ({ gold: total.gold + award.gold, xp: total.xp + award.xp }), { gold: 0, xp: 0 });
export type EndlessRewardStart = { runId: string; day: string; number: number; profile: EndlessProfile; cardChoiceBonus?: 1; xpCap?: number; battleVersion?: import('./endless.ts').EndlessBattleVersion };

const counter = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;

// --- DRAFT MOVE LIMIT ---
/** Class pick + 20 picks + 10 shared refresh tokens + 2 Pandora steps + 2 powers = 35 (v30 drafts), with headroom. */
const MAX_DRAFT_MOVES = 40;

/** Rebuild draft cards from choices rather than trusting a deck from the client. */
export function endlessDraftMove(day: string, draft: EndlessDraft, move: EndlessDraftMove): EndlessDraft {
  if (move.type === 'refresh') {
    return pendingDraftPandora(draft) || pendingDraftPower(draft) ? draft : refreshEndlessDraft(day, draft);
  }
  if (move.type === 'rerollPower') return rerollDraftPower(draft);
  if (move.type === 'draftPandora') {
    if (!pendingDraftPandora(draft)) return draft;
    if (draft.pandora === 'revealing') return move.choice === 'continue' ? { ...draft, pandora: 'opened' } : draft;
    return move.choice === 'continue' ? draft : { ...draft, pandora: move.choice === 'reveal' ? 'revealing' : 'deferred' };
  }
  if (move.type === 'draftPower') {
    const power = draftBorrowedOffers(day, draft, move.stage)[move.index];
    if (pendingDraftPandora(draft) || pendingDraftPower(draft) !== move.stage || !power) return draft;
    // Deck powers carry the player's picks; check them against the cards held at this stage.
    const targets = move.targets ?? [];
    const needsPick = powerTargetCount(power) > 0;
    if (needsPick ? !validPowerTargets(power, draftPowerTargets(day, draft, move.stage), targets) : targets.length) return draft;
    return { ...draft, powerPicks: { ...draft.powerPicks, [move.stage]: move.index },
      ...(needsPick && { powerTargets: { ...draft.powerTargets, [move.stage]: targets } }) };
  }
  if (draft.cards.length !== move.at || pendingDraftPandora(draft) || pendingDraftPower(draft)) return draft;
  const offer = endlessDraftOffers(day, draft)[move.index];
  return offer ? { ...draft, cards: [...draft.cards, ...offer.cards], roundRefresh: 0,
    ...(offer.name && { starter: offer.name }), ...(offer.name && move.size === 10 && { size: move.size }), ...((draft.starter || offer.name) && { classOfferGuarantee: true }) } : draft;
}

/** Reject non-draft input without casting client-owned data. */
export function isEndlessDraftMove(input: unknown): input is EndlessDraftMove {
  if (!input || typeof input !== 'object' || !('type' in input)) return false;
  switch (input.type) {
    case 'refresh': case 'rerollPower': return true;
    case 'pick': return 'index' in input && counter(input.index, 4) && 'at' in input && counter(input.at, 20) &&
      (!('size' in input) || (input.at === 0 && isDraftSize(input.size)));
    case 'draftPower': return 'stage' in input && (input.stage === 10 || input.stage === 20) && 'index' in input && counter(input.index, 2) &&
      (!('targets' in input) || (Array.isArray(input.targets) && input.targets.length <= 3 && input.targets.every(target => counter(target, 20))));
    case 'draftPandora': return 'choice' in input && (input.choice === 'reveal' || input.choice === 'defer' || input.choice === 'continue');
    default: return false;
  }
}

export function endlessRewardRequest(body: unknown) {
  if (!body || typeof body !== 'object' || !('runId' in body) || typeof body.runId !== 'string' ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(body.runId) ||
      !('draftMoves' in body) || !Array.isArray(body.draftMoves) || body.draftMoves.length > MAX_DRAFT_MOVES || !body.draftMoves.every(isEndlessDraftMove) ||
      !('actions' in body) || !Array.isArray(body.actions) || body.actions.length > MAX_RUN_ACTIONS || !body.actions.every(isRunAction)) return;
  // Only actions exposed by the Endless battle interface are legal for account rewards.
  if (body.actions.some(action => !['playCard','endTurn','move','skipWait','disarmTrap','nextBattleWave','battleRespite','acceptDailyPandora','takeBorrowedPower','closeBorrowedPowers','dailyEventChoice','restSite','abandon','pickCard','rerollReward','equipItem'].includes(action.type))) return;
  return { runId: body.runId, draftMoves: body.draftMoves, actions: body.actions };
}

/** Apply half normal awards and cap each resource independently. */
export function endlessPayout(runId: string, cleared: number, xpCap = ENDLESS_XP_CAP) {
  let gold = 0;
  const awards: { wave: number; gold: number; xp: number }[] = [];
  for (let wave = 1; wave <= cleared && (gold < ENDLESS_GOLD_CAP || (wave - 1) * XP_PER_ENDLESS_WAVE < xpCap); wave++) {
    const amount = Math.min(ENDLESS_GOLD_CAP - gold, Math.floor(goldRewardFor(runId, wave, wave % 5 === 0 ? 'champion' : 'horde') / 2));
    const xp = Math.max(0, Math.min(XP_PER_ENDLESS_WAVE, xpCap - (wave - 1) * XP_PER_ENDLESS_WAVE));
    awards.push({ wave, gold: amount, xp });
    gold += amount;
  }
  return awards;
}

/** Run both histories from the saved profile and independently derive wave progress. */
export function verifiedEndlessPayout(start: EndlessRewardStart, claim: NonNullable<ReturnType<typeof endlessRewardRequest>>) {
  const waves = verifiedEndlessWaves(start, claim);
  return waves === undefined ? undefined : endlessPayout(start.runId, waves, readEndlessXpCap(start.xpCap));
}

/** Replays the draft and the battle log; returns the waves cleared, or undefined if either history is invalid. */
export function verifiedEndlessWaves(start: EndlessRewardStart, claim: NonNullable<ReturnType<typeof endlessRewardRequest>>) {
  const version = isEndlessBattleVersion(start.battleVersion) ? start.battleVersion : 6;
  let draft: EndlessDraft = { number: start.number, cards: [], ...(start.cardChoiceBonus && { cardChoiceBonus: start.cardChoiceBonus }),
    ...(version >= WILD_IMBUE_ENDLESS_VERSION && { wildImbues: true }), ...(version >= STARTERS_APART_ENDLESS_VERSION && { startersApart: true }),
    ...(version >= VITAL_POWERS_ENDLESS_VERSION && { vitalPowers: true }),
    ...(version >= CLASS_POOL_OFFER_ENDLESS_VERSION && { classPoolOffers: true }), ...(version >= GUARD_EXPANSION_ENDLESS_VERSION && { guardExpansion: true }) };
  for (const move of claim.draftMoves) {
    const next = endlessDraftMove(start.day, draft, move);
    if (next === draft) return;
    draft = next;
  }
  if (!draft.starter || draft.cards.length !== endlessDraftSize(draft) || pendingDraftPandora(draft) || pendingDraftPower(draft)) return;
  let run = withDraftBorrowedPowers(createEndless(start.day, draft.cards, version, start.profile, draft.starter), start.day, draft);
  for (const action of claim.actions) {
    const next = reduceEndless(run, action);
    if (next === run) return;
    run = next;
  }
  return endlessClearedWaves(run);
}
