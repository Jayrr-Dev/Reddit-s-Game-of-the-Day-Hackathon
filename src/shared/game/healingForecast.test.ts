import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardId } from './cards.ts';
import { forecastImmediateHeal, forecastNextTurnHeal, playCard, startCombat, startPlayerTurn } from './combat.ts';

function ready(hand: CardId[], hp = 52, maxHp = 66) {
  return { ...startCombat({ hp, maxHp, deck: [], heroIds: ['squire'], might: 1, seed: 6 }), hand, energy: 10 };
}

void test('hover shows capped net healing for payable immediate healing cards only', () => {
  const state = ready(['healingPotion', 'curaga', 'siphonBolt'], 64);
  assert.equal(forecastImmediateHeal(state, 0), 2);
  assert.equal(forecastImmediateHeal(state, 0), playCard(state, 0, -1).player.hp - state.player.hp);
  assert.equal(forecastImmediateHeal(state, 1), undefined, 'a queued heal cannot heal on play');
  assert.equal(forecastImmediateHeal(state, 2), undefined, 'no guess for damage-dependent effects');
  assert.equal(forecastImmediateHeal({ ...ready(['mend'], 64), energy: 0 }, 0), undefined);
  assert.equal(forecastImmediateHeal(ready(['healingPotion'], 66), 0), 0);
});

void test('remaining Lasting healing matches the next opening, including caps and expiration', () => {
  const state = playCard(ready(['slowRecovery'], 61), 0, -1);
  assert.equal(state.player.hp, 64);
  assert.equal(forecastNextTurnHeal(state), 2);
  assert.equal(startPlayerTurn(state).player.hp - state.player.hp, 2);
  const injured = { ...state, player: { ...state.player, hp: 50 } };
  assert.equal(forecastNextTurnHeal(injured), 3);
  assert.equal(forecastNextTurnHeal({ ...injured, lastingPlays: injured.lastingPlays!.map(play => ({ ...play, expiresOnTurn: injured.turn + 1 })) }), 0);
});

void test('Wait healing previews only when due, and combines with Lasting within missing HP', () => {
  const state = playCard(playCard(ready(['slowRecovery', 'clearTheWound'], 40), 0, -1), 0, -1);
  assert.equal(forecastNextTurnHeal(state), 17);
  assert.equal(startPlayerTurn(state).player.hp - state.player.hp, 17);
  const delayed = { ...state, pendingWaitPlays: state.pendingWaitPlays!.map(p => ({ ...p, resolvesOnTurn: state.turn + 2 })) };
  assert.equal(forecastNextTurnHeal(delayed), 3);
  assert.equal(forecastNextTurnHeal({ ...state, player: { ...state.player, hp: 62 } }), 4);
});
