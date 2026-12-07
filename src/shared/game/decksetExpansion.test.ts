import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DECKSET_EXPANSION_CARD_IDS, getCard, type CardId } from './cards.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { canPlayCard, playCard, startCombat, startPlayerTurn, targetsFor } from './combat.ts';
import { describeCard } from './describe.ts';
import { imbueSlotsFor } from './imbue.ts';
import type { CombatState } from './types.ts';
import { isCardDisabled } from './cardAvailability.ts';

void test('Green Choir hits twice and no longer generates Energy', () => {
  const card = getCard('greenChoir');
  assert.deepEqual(card.effects, [
    { kind: 'damage', amount: 6, hits: 2, target: 'all' },
    { kind: 'poison', amount: 3, target: 'one' },
  ]);
  assert.equal(card.cost, 2);
});

const board = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire', 'squire', 'squire'], might: 1, seed: 6 });

/** Put enemies and all prerequisites in reach without changing the card's combat rules. */
function demoBoard(id: CardId, row: 'front' | 'horizon' | 'back'): CombatState {
  return {
    ...board,
    hand: [id, 'backhand', 'flurry', 'duststep', 'lesserHex', 'darkCloak', 'groundedBolt'],
    drawPile: ['cruelSlash', 'arcaneBolt', 'darkCloak'],
    energy: 10,
    player: { ...board.player, statuses: { ...board.player.statuses, momentum: 1 } },
    heroes: board.heroes.map((unit, col) => ({
      ...unit, row, col, hp: 300, maxHp: 300,
      statuses: { ...unit.statuses, bleed: 6, hex: 4, frost: 6, shock: 4 },
    })),
  };
}

void test('all new set cards have distinct names, rules text, and a playable combat setup', () => {
  const names = new Set<string>();
  for (const id of DECKSET_EXPANSION_CARD_IDS) {
    const card = getCard(id);
    assert.ok(!names.has(card.name), card.name);
    names.add(card.name);
    if (card.retired) {
      assert.equal(decksetOwnerOf(id), undefined, id + ' is retired');
      continue;
    }
    assert.ok(decksetOwnerOf(id), id + ' needs an owning set');
    assert.ok(describeCard(id).length, id + ' needs displayed rules');
    // Paused cards (the traps) are unplayable outside old runs.
    if (isCardDisabled(id)) continue;

    const attempts = (['front', 'horizon', 'back'] as const).map(row => {
      const state = demoBoard(id, row);
      const picks = targetsFor(state, id, 0).slice(0, card.targets).map(unit => unit.uid);
      const aim = picks.length ? picks : [0];
      return canPlayCard(state, 0) && playCard(state, 0, aim[0] ?? 0, aim, imbueSlotsFor(state, 0)[0]) !== state;
    });
    assert.ok(attempts.some(Boolean), id + ' could not resolve in a stocked training battle');
  }
});

void test('Black Hour has to be prepaid, costs no HP and gives no immediate damage', () => {
  const id = 'blackHour';
  const state = demoBoard(id, 'front');
  const played = playCard(state, 0, 0);
  assert.equal(getCard(id).hpCost, undefined);
  assert.equal(played.player.hp, state.player.hp);
  assert.equal(played.energy, state.energy - getCard(id).cost);
  assert.equal(played.pendingWaitPlays?.length, 1);
  assert.deepEqual(played.heroes.map(unit => unit.hp), state.heroes.map(unit => unit.hp));
});

void test('special shop cards do not enter the current campaign reward pool', () => {
  for (const id of DECKSET_EXPANSION_CARD_IDS) {
    const set = decksetOwnerOf(id);
    if (set !== 'imbueSet' && set !== 'otherSet') continue;
    const card = getCard(id);
    assert.ok(card.trainingOnly, id);
    assert.equal(card.type, set === 'imbueSet' ? 'imbue' : 'utility', id);
  }
});
void test('Shieldlash uses current Guard without spending it and caps bonus damage', () => {
  const id = 'shieldlash';
  const board = demoBoard(id, 'front');
  // Frost raises damage taken, so clear it to read Shieldlash's own numbers.
  const base = { ...board, heroes: board.heroes.map(unit => ({ ...unit, statuses: { ...unit.statuses, frost: 0 } })) };
  const target = base.heroes[0]!;
  const unguarded = { ...base, player: { ...base.player, guard: 0, statuses: { ...base.player.statuses, momentum: 0 } } };
  const guarded = { ...unguarded, player: { ...unguarded.player, guard: 99 } };
  const first = playCard(unguarded, 0, target.uid);
  const second = playCard(guarded, 0, target.uid);
  const effect = getCard(id).effects[0];
  assert.equal(effect?.kind, 'damage');
  if (effect?.kind !== 'damage' || !effect.guardBonus) throw new Error('Missing Guard payoff');
  assert.equal(first.heroes[0]!.hp - second.heroes[0]!.hp, effect.guardBonus.max);
  assert.equal(second.player.guard, 99);
  assert.ok(describeCard(id, guarded.player, target)[0]!.includes(String(effect.amount + effect.guardBonus.max)));
});

void test('Leap Slam hits the frontline, knocks it back 2, charges, then hits the frontline again, in order', () => {
  const id = 'runawayAnvil';
  assert.equal(getCard(id).name, 'Leap Slam');
  assert.deepEqual(getCard(id).effects.map(effect => effect.kind), ['damage', 'push', 'charge', 'damage']);
  const state = demoBoard(id, 'front');
  const units = state.heroes.map(unit => ({ ...unit, statuses: { ...unit.statuses, frost: 0, hex: 0, shock: 0, bleed: 0 } }));
  const before = { ...state, heroes: units };
  const after = playCard(before, 0, 0);
  // Both Damage 12 beats land on the same knocked-back group: at least two hits each.
  assert.ok(after.heroes.every(unit => unit.damageTaken >= 2 * 12), 'two Damage 12 beats on every frontline unit');
  assert.ok(after.heroes.every(unit => unit.row === 'front'), 'the Charge closes the Knockback gap');
});

void test("Wraith's Advance Dispels, Charges 2, then hits, and reaches two lines back", () => {
  const id = 'wraithsAdvance';
  assert.deepEqual(getCard(id).effects.map(effect => effect.kind), ['dispel', 'charge', 'damage']);
  assert.deepEqual(describeCard(id), ['Dispel 1', 'Charge 2', 'Damage 14']);
  const state = demoBoard(id, 'horizon');
  const target = state.heroes[0]!;
  assert.ok(targetsFor(state, id).some(unit => unit.uid === target.uid), 'Charge 2 brings the third line into reach');
  const after = playCard(state, 0, target.uid);
  assert.ok(after.heroes.find(unit => unit.uid === target.uid)!.damageTaken > 0);
});

void test('Coal Ram Knocks back 2 and only targets the Frontline (Sam)', () => {
  const card = getCard('coalRam');
  assert.deepEqual(card.effects, [
    { kind: 'push', rows: 2 },
    { kind: 'charge' },
    { kind: 'damage', amount: 20, hits: 1, target: 'one' },
  ]);
  assert.equal(card.frontlineOnly, true);
  assert.equal(card.cost, 4);
  assert.equal(card.edge, 'blunt');
});

void test('Candle Debt is an Energy loan: gain 3 Energy now, Strained 3 next turn, no Damage (Sam)', () => {
  const card = getCard('candleDebt');
  assert.equal(card.cost, 0);
  assert.deepEqual(card.effects, [{ kind: 'energy', amount: 3 }, { kind: 'strained', amount: 3 }]);
  const state = { ...board, hand: ['candleDebt' as CardId], energy: 1,
    player: { ...board.player, statuses: { ...board.player.statuses, strained: 0 } } };
  const played = playCard(state, 0, 0);
  assert.equal(played.energy, 4, '+3 Energy now');
  assert.equal(played.player.statuses.strained, 3);
  const clean = { ...played, player: { ...played.player, statuses: { ...played.player.statuses, strained: 0 } } };
  assert.equal(startPlayerTurn(played).energy, startPlayerTurn(clean).energy - 3, '-3 Energy next turn');
});
