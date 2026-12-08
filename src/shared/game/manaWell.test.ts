import assert from 'node:assert/strict';
import { test } from 'node:test';
import { channelBoostedCard, channelPercentOf, finishPlayerTurn, liveCardX, playCard, skipWait, startCombat, startPlayerTurn } from './combat.ts';
import { guardAmount } from './combatant.ts';
import { describeCard } from './describe.ts';
import { getCard, type CardId } from './cards.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
/** A Squire fight with the given hand and Energy. */
const fight = (hand: CardId[], energy: number): CombatState => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, hand, energy, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 500, maxHp: 500 })) };
};
/** Advances the player clock without enemy damage in the fixture. */
const nextTurn = (state: CombatState) => startPlayerTurn(finishPlayerTurn(state));

// --- ENERGY REFUNDS ---
void test('Mana Well pays its Energy next turn only when this turn ends at 0 Energy', () => {
  const baseline = nextTurn(fight([], 0)).energy;
  const welled = (state: CombatState) => ({ ...state, player: { ...state.player, statuses: { ...state.player.statuses, manaWell: 2 } } });
  assert.equal(nextTurn(welled(fight([], 0))).energy, baseline + 2);
  assert.equal(nextTurn(welled(fight([], 1))).energy, nextTurn(fight([], 1)).energy);
});

void test('Dark Surge gains 1 Energy per active Channel, ignoring plain Waits', () => {
  const pending = (id: string, cardId: CardId) => ({ id, cardId, resolvesOnTurn: 9, castTurn: 1, imbues: [], plan: {} }) as never;
  const state = { ...fight(['darkSurge'], 1), pendingWaitPlays: [pending('1:a', 'arcaneCascade'), pending('1:b', 'arcaneCascade'), pending('1:c', 'backhand')] };
  assert.equal(playCard(state, 0, -1).energy, 2);
  assert.equal(playCard(fight(['darkSurge'], 1), 0, -1).energy, 0);
});

void test('Protection Barrier grants Guard 6 per active Channel and prints its live total', () => {
  const pending = (id: string, cardId: CardId) => ({ id, cardId, resolvesOnTurn: 9, castTurn: 1, imbues: [], plan: {} }) as never;
  const state = { ...fight(['protectionBarrier'], 1), pendingWaitPlays: [pending('1:a', 'arcaneCascade'), pending('1:b', 'arcaneCascade'), pending('1:c', 'backhand')] };
  assert.equal(playCard(state, 0, -1).player.guard, guardAmount(12, state.player, 1));
  assert.equal(playCard(fight(['protectionBarrier'], 1), 0, -1).player.guard, 0);
  assert.deepEqual(describeCard('protectionBarrier').slice(0, 2), ['Guard 6', '↳ Per Active Channel']);
  assert.equal(describeCard('protectionBarrier', state.player, undefined, 0, [], undefined, liveCardX('protectionBarrier', state))[0], 'Guard ' + guardAmount(12, state.player, 1));
});


void test('Unweave costs 2 and Dispels 1 then Cleanses 1', () => {
  const base = fight(['unweave'], 2);
  const hero = { ...base.heroes[0]!, statuses: { ...base.heroes[0]!.statuses, protection: 2 } };
  const burnt = { ...base, heroes: [hero], player: { ...base.player, statuses: { ...base.player.statuses, burn: 3 } } };
  const after = playCard(burnt, 0, hero.uid);
  assert.equal(after.energy, 0);
  assert.equal(after.heroes[0]?.statuses.protection, 0);
  assert.equal(after.player.statuses.burn, 0);
});


void test('Dark Surge prints its live Energy in a fight, X outside one', () => {
  const pending = (id: string) => ({ id, cardId: 'arcaneCascade', resolvesOnTurn: 9, castTurn: 1, imbues: [], plan: {} }) as never;
  const state = { ...fight(['darkSurge'], 1), pendingWaitPlays: [pending('1:a'), pending('1:b')] };
  assert.equal(describeCard('darkSurge')[0], 'Energy X');
  assert.equal(describeCard('darkSurge', state.player, undefined, 0, [], undefined, liveCardX('darkSurge', state))[0], 'Energy 2');
});

void test('Hexagonal Matrix grants 1 Invincible per active Channel and prints its live X', () => {
  const pending = (id: string, cardId: CardId) => ({ id, cardId, resolvesOnTurn: 9, castTurn: 1, imbues: [], plan: {} }) as never;
  const state = { ...fight(['hexagonalMatrix'], 3), pendingWaitPlays: [pending('1:a', 'arcaneCascade'), pending('1:b', 'arcaneCascade'), pending('1:c', 'backhand')] };
  assert.equal(playCard(state, 0, -1).player.statuses.invincible, 2);
  assert.equal(playCard(fight(['hexagonalMatrix'], 3), 0, -1).player.statuses.invincible, 0);
  assert.deepEqual(describeCard('hexagonalMatrix').slice(0, 2), ['Invincible X', '↳ Per Active Channel']);
  assert.equal(describeCard('hexagonalMatrix', state.player, undefined, 0, [], undefined, liveCardX('hexagonalMatrix', state))[0], 'Invincible 2');
});

void test('Timeskip costs 0 and Hastes active Channels 2 turns without adding Channel growth', () => {
  const channel = (id: string, cardId: CardId, resolvesOnTurn: number) => ({ id, cardId, resolvesOnTurn, castTurn: 1, imbues: [], plan: {} }) as never;
  const base = fight(['hourglassBolt'], 0);
  const state = { ...base, turn: 2, pendingWaitPlays: [channel('1:a', 'arcaneCascade', 6), channel('1:b', 'arcaneCascade', 3), channel('1:c', 'backhand', 6)] };
  const after = playCard(state, 0, -1);
  assert.equal(after.energy, 0);
  // Channels move 2 turns closer but never earlier than next turn; plain Waits are untouched.
  assert.deepEqual(after.pendingWaitPlays?.map(spell => spell.resolvesOnTurn), [4, 3, 6]);
  assert.equal(channelPercentOf(after.pendingWaitPlays![0]!, after.turn), channelPercentOf(state.pendingWaitPlays![0]!, state.turn));
  assert.equal(describeCard('hourglassBolt')[0], 'Haste 2');
});

void test('Crimson Explosion is a Legendary 5-cost Fire Channel 5 that Burns every enemy 30', () => {
  const card = getCard('crimsonExplosion');
  assert.deepEqual([card.name, card.cost, card.rarity, card.element, card.waitTurns], ['Crimson Explosion', 5, 'legendary', 'fire', 5]);
  assert.ok(card.keywords.includes('channel'));
  assert.deepEqual(card.effects, [{ kind: 'burn', amount: 30, target: 'all' }]);
  const cast = playCard(fight(['crimsonExplosion'], 5), 0, -1);
  assert.equal(cast.pendingWaitPlays?.length, 1);
  let current = cast;
  for (let i = 0; i < 5; i++) {
    assert.equal(current.player.statuses.fatigue, 0);
    current = nextTurn(current);
  }
  assert.equal(current.pendingWaitPlays?.length, 0);
  assert.equal(current.player.statuses.fatigue, 3);
});

void test('Fallen Down is a 5-cost Epic Magic Channel 5 for Damage 60 with Fatigue 3 on release', () => {
  const card = getCard('fallenDown');
  assert.deepEqual([card.name, card.cost, card.rarity, card.waitTurns, card.releaseFatigue], ['Fallen Down', 5, 'epic', 5, 3]);
  assert.deepEqual(card.effects, [{ kind: 'damage', amount: 60, hits: 1, target: 'one' }]);
  const ready = fight(['fallenDown'], 5);
  let current = playCard(ready, 0, ready.heroes[0]!.uid);
  assert.equal(current.pendingWaitPlays?.length, 1);
  for (let i = 0; i < 5; i++) {
    assert.equal(current.player.statuses.fatigue, 0);
    current = nextTurn(current);
  }
  assert.equal(current.pendingWaitPlays?.length, 0);
  assert.equal(current.player.statuses.fatigue, 3);
});

void test('release Fatigue prints as an indented follow-up below Channel', () => {
  assert.deepEqual(describeCard('crimsonExplosion'), ['Burn 30', 'Channel 5', 'ALL units', '↳ After Fatigue 3']);
  assert.deepEqual(describeCard('fallenDown'), ['Damage 60', 'Channel 5', '↳ After Fatigue 3']);
});

void test('Crimson Explosion Burn grows with Channel like other elemental stacks', () => {
  assert.deepEqual(channelBoostedCard(getCard('crimsonExplosion'), 50).effects, [{ kind: 'burn', amount: 45, target: 'all' }]);
});

void test('Crimson Explosion applies Fatigue 3 once when a Channel is released early', () => {
  const queued = playCard(fight(['crimsonExplosion'], 10), 0, -1);
  const spell = queued.pendingWaitPlays?.[0];
  assert.ok(spell);
  assert.equal(queued.player.statuses.fatigue, 0);
  const released = skipWait({ ...queued, energy: 10 }, spell.id);
  assert.equal(released.pendingWaitPlays?.length, 0);
  assert.equal(released.player.statuses.fatigue, 3);
  assert.equal(skipWait(released, spell.id), released);
});
