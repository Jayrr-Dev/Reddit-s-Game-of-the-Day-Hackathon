import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endlessDraftMove, endlessPayout, endlessRewardRequest, endlessXpCapAtLevel, endlessXpCapForProfile, readEndlessXpCap, ENDLESS_GOLD_CAP, ENDLESS_XP_CAP, totalEndlessPayout, verifiedEndlessPayout, type EndlessDraftMove, type EndlessRewardStart } from './endlessPayout.ts';
import { endlessDraftSize, pendingDraftPandora, pendingDraftPower, type EndlessDraft } from './endlessDraft.ts';
import { LEVEL_CAP, progressionFromWins } from './character.ts';
import { goldRewardFor } from './gold.ts';
import { XP_PER_VICTORY } from './rules.ts';

const runId = '12345678-1234-1234-1234-123456789abc';

void test('Endless pays half the normal wave rate and caps Gold and XP independently', () => {
  assert.deepEqual(totalEndlessPayout(endlessPayout(runId, 0)), { gold: 0, xp: 0 });
  const first = totalEndlessPayout(endlessPayout(runId, 1));
  assert.equal(first.gold, Math.floor(goldRewardFor(runId, 1, 'horde') / 2));
  assert.equal(first.xp, XP_PER_VICTORY / 2);
  const capped = endlessPayout(runId, 10000);
  assert.deepEqual(totalEndlessPayout(capped), { gold: ENDLESS_GOLD_CAP, xp: ENDLESS_XP_CAP });
  assert.deepEqual(capped, endlessPayout(runId, 10001));
});

void test('Daily Run XP cap scales with the pinned profile level while wave rates and Gold stay fixed', () => {
  assert.equal(endlessXpCapAtLevel(1), 300);
  assert.equal(endlessXpCapAtLevel(10), 464);
  assert.equal(endlessXpCapAtLevel(25), 820);
  assert.equal(endlessXpCapAtLevel(50), 1645);
  assert.equal(endlessXpCapAtLevel(LEVEL_CAP), endlessXpCapAtLevel(LEVEL_CAP - 1));

  const profile = { wins: 30, xpStartWins: 0, bonusXp: 200, shopRings: [], rings: { bossWins: 0, rareSlots: [] }, edits: [] };
  const pinned = endlessXpCapForProfile(profile);
  assert.equal(pinned, endlessXpCapAtLevel(progressionFromWins(profile.wins, false, 0, 200).level));
  assert.ok(endlessXpCapForProfile({ ...profile, bonusXp: 5000 }) > pinned);
  assert.deepEqual(totalEndlessPayout(endlessPayout(runId, 1000, pinned)), { gold: ENDLESS_GOLD_CAP, xp: pinned });
  assert.deepEqual(totalEndlessPayout(endlessPayout(runId, 1000, readEndlessXpCap(undefined))), { gold: ENDLESS_GOLD_CAP, xp: ENDLESS_XP_CAP });

  const maxCap = endlessXpCapAtLevel(LEVEL_CAP);
  const capped = endlessPayout(runId, 1000, maxCap);
  assert.ok(capped.every(wave => wave.xp <= XP_PER_VICTORY / 2));
  assert.equal(capped.at(-1)?.gold, 0);
  assert.equal(capped.at(-1)?.xp, maxCap % (XP_PER_VICTORY / 2));
  assert.deepEqual(totalEndlessPayout(capped), { gold: ENDLESS_GOLD_CAP, xp: maxCap });
  assert.deepEqual(capped, endlessPayout(runId, 1001, maxCap));
});

void test('Endless earns nothing on an empty verified draft run and ignores client-supplied deck or scores', () => {
  const start: EndlessRewardStart = { runId, number: 1, day: '2026-12-03',
    profile: { wins: 0, shopRings: [], rings: { bossWins: 0, rareSlots: [] }, edits: [] } };
  const draftMoves: EndlessDraftMove[] = [];
  let draft: EndlessDraft = { number: 1, cards: [] };
  for (let i = 0; i < 26; i++) {
    const stage = pendingDraftPower(draft);
    const move: EndlessDraftMove | undefined = pendingDraftPandora(draft) ? { type: 'draftPandora', choice: 'defer' }
      : stage ? { type: 'draftPower', stage, index: 0 }
      : draft.cards.length < endlessDraftSize(draft) ? { type: 'pick', index: 0, at: draft.cards.length } : undefined;
    if (!move) break;
    const next = endlessDraftMove(start.day, draft, move);
    assert.notEqual(next, draft);
    draft = next;
    draftMoves.push(move);
  }
  const claim = endlessRewardRequest({ runId, draftMoves, actions: [{ type: 'abandon' }], waves: 1000, gold: 100000 });
  assert.ok(claim);
  assert.deepEqual(verifiedEndlessPayout(start, claim), []);
  assert.equal(verifiedEndlessPayout(start, { ...claim, draftMoves: draftMoves.slice(1) }), undefined);
  assert.equal(endlessRewardRequest({ runId, draftMoves, actions: [{ type: 'starterDeck' }] }), undefined);
});
