import { ENDLESS_BATTLE_VERSION } from '../../shared/game/endless';
import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import { endlessDraftCardChoiceBonus, restoreEndlessProfile, type EndlessProfile } from '../../shared/game/endless';
import { endlessPayout, endlessRewardRequest, endlessXpCapForProfile, readEndlessXpCap, verifiedEndlessWaves, totalEndlessPayout, type EndlessRewardStart } from '../../shared/game/endlessPayout';
import { redisKeys } from './redisKeys';

// Fixed receipt radix; changing it would misdecode already-banked per-wave rewards.
const XP_FACTOR = 301;

/** Endless credits are separate from Story victories, so one never inflates the other. */
export async function readEndlessEarnings(userId: string) {
  const rows = await redis.zRange(redisKeys.endlessEarnings(userId), 0, -1, { by: 'rank' });
  return totalEndlessPayout(rows.map(({ score }) => ({ gold: Math.floor(score / XP_FACTOR), xp: score % XP_FACTOR })));
}

/** Bind the draft seed and account equipment to a server-owned run ID. */
export async function startEndlessRewards(userId: string, day: string, number: number, profile: EndlessProfile) {
  const cardChoiceBonus = endlessDraftCardChoiceBonus(day, profile);
  const start: EndlessRewardStart = { runId: randomUUID(), day, number, profile, battleVersion: ENDLESS_BATTLE_VERSION, xpCap: endlessXpCapForProfile(profile), ...(cardChoiceBonus && { cardChoiceBonus }) };
  await redis.set(redisKeys.endlessBaseline(userId, start.runId), JSON.stringify(start),
    { expiration: new Date(Date.now() + 48 * 60 * 60 * 1000) });
  return start;
}

/**
 * Each verified wave has a fixed receipt; refreshing or retrying cannot double-pay it.
 * Also returns the verified waves and the run's day, so the caller can rank the run.
 */
export async function creditEndlessEarnings(userId: string, body: unknown) {
  const claim = endlessRewardRequest(body);
  if (!claim) return;
  const raw = await redis.get(redisKeys.endlessBaseline(userId, claim.runId));
  if (!raw) return;
  const start: EndlessRewardStart = JSON.parse(raw);
  const profile = restoreEndlessProfile(start.profile);
  if (!profile || start.runId !== claim.runId) return;
  const waves = verifiedEndlessWaves({ ...start, profile }, claim);
  if (waves === undefined) return;
  const awards = endlessPayout(start.runId, waves, readEndlessXpCap(start.xpCap));
  if (awards.length) await redis.zAdd(redisKeys.endlessEarnings(userId), ...awards.map(({ wave, gold, xp }) => ({
    member: claim.runId + ':' + wave, score: gold * XP_FACTOR + xp,
  })));
  return { reward: totalEndlessPayout(awards), waves, day: start.day };
}
