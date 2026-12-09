import assert from 'node:assert/strict';
import test from 'node:test';
import { drawCards, finishPlayerTurn, playCard, startCombat, startPlayerTurn } from './combat.ts';
import type { CardId } from './cards.ts';
import { defersLastingRecycle } from './lastingRecycle.ts';
import { createRun, isRunAction, replayRun, runReducer, type RunAction, type RunState } from './run.ts';
import { createEndless, reduceEndless } from './endless.ts';

function fight(deck: CardId[], deferLastingRecycle = true) {
  return startCombat({ hp: 50, maxHp: 999, deck, heroIds: ['squire'], might: 1, seed: 7,
    copyImbues: {}, runWideUses: true, deferLastingRecycle });
}

const nextRound = (state: ReturnType<typeof fight>) => startPlayerTurn(finishPlayerTurn(state));

void test('Slow Recovery stays sealed through reshuffles and returns as the same copy exactly once', () => {
  const id = 'slowRecovery';
  const initial = fight([id, 'backhand']);
  const slot = initial.hand.indexOf(id);
  const copy = initial.copies!.hand[slot]!;
  let state = playCard(initial, slot, 0);
  assert.equal(state.lastingPlays?.[0]?.copy, copy);
  assert.equal(state.discardPile.length, 0);
  assert.equal(state.player.hp, 53);
  for (const hp of [56, 59, 62]) {
    state = nextRound(state);
    assert.equal(state.player.hp, hp);
    assert.equal(state.hand.includes('backhand'), true, 'the remaining card really did reshuffle');
    assert.equal(state.hand.includes(id), false);
    assert.equal([...state.copies!.hand, ...state.copies!.draw, ...state.copies!.discard].includes(copy), false);
  }
  state = nextRound(state);
  assert.equal(state.player.hp, 62);
  assert.equal(state.lastingPlays?.length, 0);
  assert.deepEqual(state.discardPile, [id]);
  assert.deepEqual(state.copies!.discard, [copy]);
  const drawn = drawCards(state, 5);
  assert.equal(drawn.hand.filter(card => card === id).length, 1);
  assert.equal(drawn.copies!.hand[drawn.hand.indexOf(id)], copy);
});

void test('a second owned Slow Recovery can be reshuffled while the cast copy is sealed', () => {
  const id = 'slowRecovery';
  const initial = fight([id, id, 'backhand']);
  const slot = initial.hand.indexOf(id);
  const sealed = initial.copies!.hand[slot]!;
  const active = nextRound(playCard(initial, slot, 0));
  const visibleCopies = active.hand.flatMap((card, index) => card === id ? [active.copies!.hand[index]] : []);
  assert.deepEqual(visibleCopies, [1 - sealed]);
  assert.equal(active.lastingPlays?.[0]?.copy, sealed);
});

void test('Lasting Remove is held until expiry then goes to the Removed pile, not discard', () => {
  const id = 'crownOfCinders';
  let state = playCard(fight([id]), 0, 0);
  assert.equal(state.removedPile.includes(id), false);
  while (state.lastingPlays?.length) state = nextRound(state);
  assert.deepEqual(state.removedPile, [id]);
  assert.equal(state.discardPile.includes(id), false);
  assert.equal(drawCards(state, 5).hand.includes(id), false);
});

void test('a surviving Lasting Consume spends immediately, but only recycles when the effect ends', () => {
  const id = 'pilgrimStep';
  let state = playCard(fight([id]), 0, 0);
  assert.equal(state.usesSpent[id], 1);
  assert.equal(state.lastingPlays?.[0]?.recycleAtExpiry, true);
  assert.equal(state.discardPile.includes(id), false);
  while (state.lastingPlays?.length) state = nextRound(state);
  assert.equal(state.usesSpent[id], 1, 'expiry does not spend a second use');
  assert.deepEqual(state.discardPile, [id]);
  const drawn = drawCards(state, 1);
  const lastCast = playCard(drawn, 0, 0);
  assert.deepEqual(lastCast.exhausted, [id]);
  assert.deepEqual(lastCast.copies?.destroyed, [0]);
  assert.equal(lastCast.lastingPlays?.[0]?.recycleAtExpiry, undefined);
});

void test('existing issued versions preserve their old recycle order; current local play gets the fix', () => {
  const id = 'slowRecovery';
  const after = playCard(fight([id], false), 0, 0);
  assert.ok(after.lastingPlays?.length);
  assert.deepEqual(after.discardPile, [id]);
  assert.equal(defersLastingRecycle({ dailyKey: '2026-12-10', conquestVersion: 203 }), false);
  assert.equal(defersLastingRecycle({ dailyKey: '2026-12-09', conquestVersion: 204, rankedDaily: true }), false);
  assert.equal(defersLastingRecycle({ dailyKey: '2026-12-09', conquestVersion: 204, rankedDaily: true, localMaps: true }), true);
  assert.equal(defersLastingRecycle({ dailyKey: '2026-12-10', conquestVersion: 204, rankedDaily: true }), true);
  assert.equal(defersLastingRecycle({ dailyKey: 'endless', currentEndlessLastingRecycle: true }), true);
});

void test('local adoption appends to the action log without changing its original replay', () => {
  const day = '2026-12-09';
  const choose = { type: 'chooseStop', option: 0 } as const;
  const migration = { type: 'lastingRecycle' } as const;
  assert.equal(isRunAction(migration), true);
  assert.equal(isRunAction({ ...migration, extra: true }), false);
  const replay = (actions: RunAction[]) => replayRun(day, actions, undefined, 0, 0, [], undefined, 1,
    undefined, false, 203, 0, false, 0, [], true);
  const before = replay([choose]);
  const restored = replay([choose, migration]);
  assert.deepEqual(restored, runReducer(before, migration));
  assert.deepEqual(restored.stats, before.stats);
  assert.deepEqual(restored.deck, before.deck);
  assert.equal(restored.conquestVersion, before.conquestVersion);
  assert.equal(replay([choose]).lastingRecycleAdopted, undefined);
  assert.equal(restored.lastingRecycleAdopted, true);
  assert.equal(runReducer(restored, migration), restored);
});

void test('existing local Daily and unsigned Endless adopt; live ranked and signed Endless stay locked', () => {
  const migration = { type: 'lastingRecycle' } as const;
  const day = '2026-12-09';
  const ranked = { ...createRun(day), rankedDaily: { deck: ['slowRecovery'] as CardId[] } };
  assert.equal(runReducer(ranked, migration), ranked);
  const localDaily = { ...ranked, localMaps: true as const };
  assert.equal(runReducer(localDaily, migration).lastingRecycleAdopted, true);
  const signedEndless = createEndless(day, ['slowRecovery'], 62);
  assert.equal(reduceEndless(signedEndless, migration), signedEndless);
  const localEndless = { ...signedEndless, localUnsignedEndless: true as const };
  assert.equal(reduceEndless(localEndless, migration).lastingRecycleAdopted, true);
});

void test('an old local fight finishes its current Lasting spell before adopting', () => {
  const migration = { type: 'lastingRecycle' } as const;
  const id = 'slowRecovery';
  const oldFight = playCard(fight([id], false), 0, 0);
  const source = createEndless('2026-12-09', [id], 62);
  assert.equal(source.phase.kind, 'combat');
  if (source.phase.kind !== 'combat') return;
  const phase = { ...source.phase, combat: oldFight };
  const local: RunState = { ...source, localUnsignedEndless: true, phase };
  assert.equal(runReducer(local, migration), local);
  let state = oldFight;
  while (state.lastingPlays?.length) state = nextRound(state);
  const after = runReducer({ ...local, phase: { ...phase, combat: state } }, migration);
  assert.equal(after.phase.kind, 'combat');
  if (after.phase.kind !== 'combat') return;
  assert.equal(after.phase.combat.player.deferLastingRecycle, true);
  assert.deepEqual(after.phase.combat.hand, state.hand);
  assert.deepEqual(after.phase.combat.discardPile, state.discardPile);
  assert.deepEqual(after.phase.combat.copies, state.copies);
  const cast = playCard(after.phase.combat, after.phase.combat.hand.indexOf(id), 0);
  assert.equal(cast.lastingPlays?.[0]?.cardId, id);
  assert.equal(cast.discardPile.includes(id), false);
});
