import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun } from '../../shared/game/run.ts';
import { acquisitionCueOf, gainedRunCollectible } from './acquisition.ts';

void test('a confirmed duplicate card copy counts as an acquisition', () => {
  const run = createRun('2026-12-03');
  assert.equal(gainedRunCollectible(run, { ...run, deck: [...run.deck, run.deck[0]!] }, { type: 'pickCard', offerIndex: 0 }), true);
});

void test('declining or previewing an offer does not count', () => {
  const run = createRun('2026-12-03');
  assert.equal(gainedRunCollectible(run, { ...run }, { type: 'pickCard', offerIndex: null }), false);
  assert.equal(gainedRunCollectible(run, { ...run }, { type: 'rerollReward' }), false);
});

void test('returning a card from the stash does not count', () => {
  const run = createRun('2026-12-03');
  const [id, ...deck] = run.deck;
  const stashed = { ...run, deck, restStash: [{ id: id!, usesSpent: 0 }] };
  assert.equal(gainedRunCollectible(stashed, run, { type: 'restSite', choice: 'continue' }), false);
});

void test('a World Item and the first Hex Box count, but an owned Hex Box does not', () => {
  const run = createRun('2026-12-03');
  const itemAction = { type: 'sinCurioBuy', index: 0 } as const;
  const box = { ...run, foundHexBox: true as const };
  assert.equal(gainedRunCollectible(run, box, itemAction), true);
  assert.equal(gainedRunCollectible(box, { ...box }, itemAction), false);
  assert.equal(gainedRunCollectible(run, { ...run, worldShopPurchases: ['tomeOfRegret'] }, itemAction), true);
});

void test('a Pandora reveal owns its cue even if it also grants a card', () => {
  const run = createRun('2026-12-03');
  assert.equal(gainedRunCollectible(run, { ...run, deck: [...run.deck, run.deck[0]!] }, { type: 'acceptDailyPandora' }), false);
});

void test('a new card cues the stash sound, a World Item cues the prize sound', () => {
  const run = createRun('2026-12-03');
  assert.deepEqual(acquisitionCueOf(run, { ...run, deck: [...run.deck, run.deck[0]!] }, { type: 'pickCard', offerIndex: 0 }), { kind: 'card' });
  assert.deepEqual(acquisitionCueOf(run, { ...run, worldShopPurchases: ['tomeOfRegret'] }, { type: 'sinCurioBuy', index: 0 }), { kind: 'collectible' });
  assert.equal(acquisitionCueOf(run, { ...run }, { type: 'rerollReward' }), undefined);
});

void test('a Legendary card marks its cue for the Legendary fanfare', () => {
  const run = createRun('2026-12-03');
  const action = { type: 'pickCard', offerIndex: 0 } as const;
  const isLegendary = ({ cards }: { cards: readonly string[] }) => cards.includes('penumbra');
  assert.deepEqual(acquisitionCueOf(run, { ...run, deck: [...run.deck, 'penumbra'] }, action, isLegendary), { kind: 'card', legendary: true });
  assert.deepEqual(acquisitionCueOf(run, { ...run, deck: [...run.deck, run.deck[0]!] }, action, isLegendary), { kind: 'card' });
});

void test('curio World Items and curio relics cue the prize sound', () => {
  const run = createRun('2026-12-03');
  const curio = { type: 'storyCurioChoice', choice: 0 } as const;
  assert.deepEqual(acquisitionCueOf(run, { ...run, storyCurioWorldItems: [{ item: 'hex-box', quantity: 1, eventId: 'x' }] } as never, curio), { kind: 'collectible' });
  assert.deepEqual(acquisitionCueOf(run, { ...run, storyCurioRelics: ['x'] } as never, curio), { kind: 'collectible' });
});
