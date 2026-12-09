import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DECKSET_EXPANSION_CARD_IDS, getCard, type CardId } from './cards.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { canPlayCard, playCard, playCardSteps, startCombat, startPlayerTurn, targetsFor } from './combat.ts';
import { describeBashRule, describeCard } from './describe.ts';
import { cardDamageWithGuard } from './combatant.ts';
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

void test('Rift Hook pulls and deals damage without drawing, even with Momentum', () => {
  const id = 'riftHook';
  const card = getCard(id);
  assert.deepEqual(card.effects, [
    { kind: 'pull', rows: 2 },
    { kind: 'damage', amount: 13, hits: 1, target: 'one' },
  ]);
  assert.equal(card.momentumBonus, undefined);
  assert.doesNotMatch(describeCard(id).join(' '), /draw|momentum/i);
  const state = demoBoard(id, 'front');
  const aim = state.heroes[0]!.uid;
  const played = playCard(state, 0, aim, [aim]);
  assert.notEqual(played, state);
  assert.deepEqual(played.drawPile, state.drawPile);
});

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
void test('Bash ranks add 50%, 100%, or 150% of Guard without a damage cap', () => {
  assert.deepEqual(([1, 2, 3] as const).map(level => cardDamageWithGuard(0, 99, undefined, level)), [49, 99, 148]);
  assert.match(describeBashRule('Bash III')!.description, /150%/);
});

void test('Shieldlash Bash II reads current Guard and spends half once', () => {
  const id = 'shieldlash';
  const state = demoBoard(id, 'front');
  const base = { ...state, heroes: state.heroes.map(unit => ({ ...unit, statuses: { ...unit.statuses, frost: 0, shock: 0, bleed: 0 } })) };
  const target = base.heroes[0]!;
  const unguarded = { ...base, player: { ...base.player, guard: 0, statuses: { ...base.player.statuses, momentum: 0 } } };
  const guarded = { ...unguarded, player: { ...unguarded.player, guard: 99 } };
  const first = playCard(unguarded, 0, target.uid);
  const second = playCard(guarded, 0, target.uid);
  assert.equal(first.heroes[0]!.hp - second.heroes[0]!.hp, 99);
  assert.equal(second.player.guard, 50);
  assert.deepEqual(describeCard(id), ['Damage 10', 'Bash II']);
  assert.equal(describeCard(id, guarded.player, target)[0], 'Damage 109');
  const old = { ...guarded, player: { ...guarded.player, legacyBash: true as const } };
  const beforeRework = playCard(old, 0, target.uid);
  assert.equal(first.heroes[0]!.hp - beforeRework.heroes[0]!.hp, 10);
  assert.equal(beforeRework.player.guard, 99);
});

void test('Wardplate Retort gains Guard 10 then Bashes Frontline using the same Guard for every hit', () => {
  const id = 'wardplateRetort';
  const initial = demoBoard(id, 'front');
  const state = { ...initial, player: { ...initial.player, guard: 20, statuses: { ...initial.player.statuses, momentum: 0 } },
    heroes: initial.heroes.map((unit, index) => ({ ...unit, row: index === 2 ? 'back' as const : 'front' as const,
      statuses: { ...unit.statuses, frost: 0, shock: 0, bleed: 0 } })) };
  assert.deepEqual(describeCard(id), ['Guard 10', 'Bash II', '↳ Frontline Units', 'Knockback 2']);
  const steps = playCardSteps(state, 0, state.heroes[0]!.uid);
  assert.equal(steps[0]?.player.guard, 30, 'Guard lands before Bash');
  assert.deepEqual(steps[1]?.heroes.map(unit => unit.hp), [270, 270, 300]);
  assert.equal(steps.at(-1)?.player.guard, 15, 'multiple targets spend Guard just once');
});

void test('Citadel Reversal doubles its Guard gain before bashing the frontline once', () => {
  const initial = demoBoard('citadelReversal', 'front');
  const state = { ...initial, player: { ...initial.player, guard: 12, statuses: { ...initial.player.statuses, momentum: 0 } },
    heroes: initial.heroes.map((unit, i) => ({ ...unit, row: i === 2 ? 'back' as const : 'front' as const,
      statuses: { ...unit.statuses, frost: 0, shock: 0, bleed: 0 } })) };
  const steps = playCardSteps(state, 0, state.heroes[0]!.uid);
  assert.equal(steps[1]?.player.guard, 42);
  const result = steps.at(-1)!;
  assert.deepEqual(result.heroes.map(unit => unit.hp), [237, 237, 300]);
  assert.equal(result.player.guard, 21);
  assert.equal(result.player.statuses.fortify ?? 0, 0);
});

void test('Tempered Carapace grants Armor and Guard without spending either on a Bash', () => {
  const state = demoBoard('temperedCarapace', 'front');
  const result = playCard(state, 0, 0);
  assert.equal(result.player.statuses.armor, 3);
  assert.equal(result.player.guard, state.player.guard + 8);
  assert.deepEqual(result.heroes.map(unit => unit.hp), state.heroes.map(unit => unit.hp));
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

void test('Veilbreaker Cut dispels before charging and striking the Frontline', () => {
  const id = 'veilbreakerCut';
  const card = getCard(id);
  assert.equal(card.cost, 3);
  assert.equal(card.frontlineOnly, true);
  assert.deepEqual(describeCard(id), ['Dispel 1', 'Charge 2', 'Damage 13']);
  const state = demoBoard(id, 'front');
  const target = state.heroes[0]!;
  const protectedTarget = { ...target, statuses: { ...target.statuses, invincible: 1 } };
  const played = playCard({ ...state, heroes: [protectedTarget, ...state.heroes.slice(1)] }, 0, target.uid);
  const defender = played.heroes.find(unit => unit.uid === target.uid) ?? played.fallen.find(unit => unit.uid === target.uid);
  assert.ok(defender && defender.damageTaken > 0, 'Dispel removed Invincible before damage');
  assert.equal(played.player.guard, state.player.guard);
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
