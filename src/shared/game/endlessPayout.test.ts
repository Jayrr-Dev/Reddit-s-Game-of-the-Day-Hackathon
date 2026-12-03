import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endlessDraftMove, endlessPayout, endlessRewardRequest, ENDLESS_GOLD_CAP, ENDLESS_XP_CAP, totalEndlessPayout, verifiedEndlessPayout, type EndlessDraftMove, type EndlessRewardStart } from './endlessPayout.ts';
import { endlessDraftSize, pendingDraftPandora, pendingDraftPower, type EndlessDraft } from './endlessDraft.ts';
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
