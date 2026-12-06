import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard } from './cards.ts';
import { canPlayCard, canPlayCardOnSelf, finishPlayerTurn, playCard, skipWait, startCombat, startPlayerTurn, targetsFor, waitLandingTargets, waitTargetsFor } from './combat.ts';
import { describeCard } from './describe.ts';
import type { CombatState } from './types.ts';

const fixture = () => {
  const state = startCombat({ hp: 70, maxHp: 100, might: 1, heroIds: ['squire', 'archer', 'squire', 'squire'], deck: ['blackNote'], seed: 123 });
  return { ...state, hand: ['blackNote'], heroes: state.heroes.map((unit, index) => ({
    ...unit, maxHp: [150, 80, 95, 75][index]!, hp: [60, 70, 71, 60][index]!, guard: 999,
    statuses: { ...unit.statuses, protection: 6 },
  })) } satisfies CombatState;
};
const settle = (state: CombatState, turns: number) => {
  for (let tick = 0; tick < turns; tick++) state = startPlayerTurn(finishPlayerTurn(state));
  return state;
};

void test('Gravenote names just one strictly lower current-HP enemy, never compares max HP, and never enters ordinary loot', () => {
  const state = fixture();
  const [named, equal, larger, other] = state.heroes;
  assert.ok(named && equal && larger && other);
  assert.equal(getCard('blackNote').name, 'Gravenote');
  assert.equal(getCard('blackNote').questOnly, true);
  assert.equal(getCard('blackNote').waitTurns, 8);
  assert.deepEqual(describeCard('blackNote'), ['Kill if foe HP is below yours.', 'Uses 3/3, Wait 8']);
  assert.ok(!cardsOfRarity('legendary').includes('blackNote'));
  assert.deepEqual(targetsFor(state, 'blackNote').map(unit => unit.uid), [named.uid, other.uid]);
  assert.ok(canPlayCard(state, 0));
  assert.ok(!canPlayCardOnSelf(state, 0));
  assert.equal(playCard(state, 0, equal.uid), state);
  assert.equal(playCard(state, 0, larger.uid), state);
  assert.ok(!canPlayCard({ ...state, heroes: [equal, larger] }, 0));
});

void test('Gravenote waits eight turns then kills through Guard and Protection with normal fallen accounting', () => {
  const state = fixture();
  const uid = state.heroes[0]!.uid;
  const queued = playCard(state, 0, uid);
  const spell = queued.pendingWaitPlays?.[0];
  assert.ok(spell);
  assert.equal(spell.resolvesOnTurn, state.turn + 8);
  assert.deepEqual(waitLandingTargets(queued, spell), [uid]);
  assert.deepEqual(waitTargetsFor(queued, spell).map(unit => unit.uid), [uid]);
  const five = settle(queued, 7);
  assert.equal(five.heroes.find(unit => unit.uid === uid)?.hp, 60);
  const six = settle(five, 1);
  assert.equal(six.heroes.some(unit => unit.uid === uid), false);
  assert.equal(six.slain, state.slain + 1);
  assert.equal(six.fallen.at(-1)?.uid, uid);
  assert.equal(six.pendingWaitPlays?.length, 0);
  assert.deepEqual(six.heroes.map(unit => unit.uid), state.heroes.slice(1).map(unit => unit.uid));
});

void test('Gravenote returns to the deck twice and only enters Remove on its third use', () => {
  const start = fixture();
  let current: CombatState = { ...start, heroes: start.heroes.map(unit => ({ ...unit, hp: 40 })) };
  for (let uses = 1; uses <= 3; uses++) {
    const index = current.hand.indexOf('blackNote');
    assert.ok(index >= 0);
    current = settle(playCard(current, index, current.heroes[0]!.uid), 8);
    assert.equal(current.slain, uses);
    assert.deepEqual(current.removedPile, uses === 3 ? ['blackNote'] : []);
    assert.deepEqual(current.exhausted, []);
    assert.equal(current.usesSpent.blackNote ?? 0, uses === 3 ? 0 : uses);
    if (uses < 3) {
      assert.ok(current.discardPile.includes('blackNote'));
      current = settle(current, 1); // Wait resolves after the turn's draw.
    }
  }
});

void test('Gravenote does not jump to another enemy when the named target dies, reaches your current HP, or cannot be aimed at', () => {
  const state = fixture();
  const uid = state.heroes[0]!.uid;
  const other = state.heroes[3]!.uid;
  const queued = playCard(state, 0, uid);
  const spell = queued.pendingWaitPlays?.[0];
  assert.ok(spell);
  assert.equal(skipWait({ ...queued, trainingInfiniteEnergy: true }, spell.id, other).pendingWaitPlays?.length, 1);
  for (const invalid of [
    { ...queued, heroes: queued.heroes.filter(unit => unit.uid !== uid) },
    { ...queued, player: { ...queued.player, hp: 60 } },
    { ...queued, heroes: queued.heroes.map(unit => unit.uid === uid ? { ...unit, hp: 70 } : unit) },
    { ...queued, heroes: queued.heroes.map(unit => unit.uid === uid ? { ...unit, statuses: { ...unit.statuses, cloak: 3 } } : unit) },
  ]) {
    assert.deepEqual(waitLandingTargets(invalid, spell), []);
    const ready = { ...invalid, turn: spell.resolvesOnTurn - 1 };
    const resolved = startPlayerTurn(finishPlayerTurn(ready));
    assert.equal(resolved.heroes.find(unit => unit.uid === other)?.hp, 60);
    assert.equal(resolved.slain, state.slain);
    assert.equal(resolved.pendingWaitPlays?.length, 0);
  }
});

