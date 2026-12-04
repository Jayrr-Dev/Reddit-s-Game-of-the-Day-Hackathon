import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, type CardId } from './cards.ts';
import { canPlayCard, endTurnSteps, playCard, startCombat } from './combat.ts';
import { decksetBattleDeck } from './decksetProfiles.ts';
import { describeCard } from './describe.ts';
import { attackWithFieldGolems, FIELD_SLOTS, fieldObjectDamage, fieldFrostOnHit, openPlacementSlots } from './fieldObjects.ts';
import type { CombatState } from './types.ts';

const fight = (card: CardId, frost = 0): CombatState => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [card], heroIds: ['squire'], might: 1, seed: 19 });
  return { ...state, energy: 10, heroes: state.heroes.map(unit => ({
    ...unit, row: 'front', col: 1, hp: 100, maxHp: 100, statuses: { ...unit.statuses, frost },
  })) };
};

void test('Frostguard offers a freeze spell, a summon, and two magic Knockback spells without changing saved-run loot', () => {
  for (const id of ['rimeRam', 'rimeFamiliar', 'wintersGrasp', 'avalancheBell'] as const) {
    assert.ok(decksetBattleDeck('frostSet').includes(id));
    assert.ok(!cardsOfRarity(getCard(id).rarity).includes(id));
    assert.equal(getCard(id).type, 'magic');
  }
});

void test("Winter's Grasp freezes the aimed enemy for one turn", () => {
  const state = fight('wintersGrasp');
  const played = playCard(state, 0, state.heroes[0]!.uid);
  assert.equal(played.heroes[0]?.frozenTurns, 1);
  assert.equal(played.heroes[0]?.statuses.frost, 4);
  assert.ok(endTurnSteps(played).some(step => step.move?.name === 'Frozen'));
});

void test('Rime Ram and Avalanche Bell shatter existing Frost with Knockback', () => {
  for (const id of ['rimeRam', 'avalancheBell'] as const) {
    const state = fight(id, 10);
    const played = playCard(state, 0, state.heroes[0]!.uid);
    assert.equal(played.heroes[0]?.statuses.frost, 0);
    assert.equal(played.heroes[0]?.frostShatterDamageTaken, 22, "the Ice hit adds one stack before Shatter");
  }
});

void test('Rime Familiar summons into a free tile and builds Frost with its attack', () => {
  const initial = fight('rimeFamiliar');
  assert.ok(canPlayCard(initial, 0));
  const slot = openPlacementSlots(initial).find(slot => FIELD_SLOTS[slot]?.row === 'front') ?? openPlacementSlots(initial)[0];
  assert.notEqual(slot, undefined);
  const placed = playCard(initial, 0, slot!);
  assert.equal(placed.fieldObjects?.[0]?.kind, 'rimeFamiliar');
  const tile = FIELD_SLOTS[slot!]!;
  const state: CombatState = { ...placed, heroes: placed.heroes.map(unit => ({
    ...unit, row: tile.row, col: tile.col === 0 ? 1 : tile.col - 1,
  })) };
  const after = attackWithFieldGolems(state);
  assert.equal(after.heroes[0]?.statuses.frost, 5);
  assert.ok(describeCard('rimeFamiliar').includes('Frost 5'));
});

void test('Frost summons trade direct damage for setup and preserve older stats', () => {
  const player = fight('rimeFamiliar').player;
  const legacy = { ...player, legacyFrostSummons: true as const };
  for (const [kind, current, old] of [
    ['rimeFamiliar', [2, 5], [4, 2]], ['iceBenny', [3, 4], [6, 0]], ['iceGolem', [5, 6], [15, 0]],
  ] as const) {
    assert.deepEqual([fieldObjectDamage(kind, player), fieldFrostOnHit(kind, player)], current);
    assert.deepEqual([fieldObjectDamage(kind, legacy), fieldFrostOnHit(kind, legacy)], old);
  }
});

void test('Frost summon damage scales with the caster, but Magic Damage does not multiply Frost stacks', () => {
  const player = { ...fight('rimeFamiliar').player, borrowedStats: { magicPercent: 100 } };
  const previous = { ...player, legacyIceSummonScaling: true as const };
  for (const [kind, current, frost, old] of [
    ['rimeFamiliar', 4, 5, 2], ['iceBenny', 6, 4, 3], ['iceGolem', 10, 6, 5],
  ] as const) {
    assert.equal(fieldObjectDamage(kind, player), current);
    assert.equal(fieldFrostOnHit(kind, player), frost);
    assert.equal(fieldObjectDamage(kind, previous), old);
    assert.ok(describeCard(kind, player).includes('Magic Damage ' + current));
  }
});
