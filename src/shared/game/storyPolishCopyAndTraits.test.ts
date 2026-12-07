import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCharacter, setTraitNode, traitNodeArms, traitNodeCost, traitNodeGains, traitPointsAvailable } from './character.ts';
import { createCombatant } from './combatant.ts';
import { describeCardRules } from './describe.ts';
import { getCard } from './cards.ts';
import { createRun, canChooseStoryCurio, isStoryCurioChoiceVisible } from './run.ts';
import { storyCurioFor } from './storyCurios.ts';
import { STORY_POLISH_CONQUEST_VERSION as current } from './conquestAreas.ts';
import { starterDeck, starterNames, signatures, validStarter } from './starters.ts';

void test('new starting decks hold 10 cards and introduce class Commons; historical decks stay valid', () => {
  for (const name of starterNames) {
    const current = starterDeck(name);
    const legacy = starterDeck(name, false);
    assert.equal(current.length, 10);
    // Two class Commons, except Archer, which lost Arrow Rain in the 10-card cut; the signature stays at least a pair.
    assert.ok(current.filter(id => getCard(id).rarity === 'common').length >= (name === 'Archer' ? 1 : 2));
    assert.ok(current.filter(id => id === signatures[name]).length >= 2);
    assert.ok(validStarter(name, current));
    assert.equal(validStarter(name, current, false), false);
    assert.ok(validStarter(name, legacy, false));
    assert.ok(validStarter(name, legacy, true, false));
  }
});

void test('Max HP purchases and refunds use two points without repricing shield-only or legacy nodes', () => {
  const basic = createCharacter();
  const initial = { ...basic, twoPointVigor: true as const };
  const cost = (node: number) => traitNodeCost(initial, 'vigor', node);
  assert.equal(cost(1), 2);
  assert.equal(traitNodeCost(basic, 'vigor', 1), 1);
  const armNodes = Object.values(traitNodeArms('vigor')).flat();
  const shield = armNodes.find(node => !traitNodeGains('vigor', node).maxHp && !!traitNodeGains('vigor', node).shieldPercent);
  assert.ok(shield !== undefined);
  assert.equal(cost(shield), 1);
  const spent = setTraitNode(initial, 'vigor', 1, true);
  assert.equal(traitPointsAvailable(spent), 0);
  assert.equal(traitPointsAvailable(setTraitNode(spent, 'vigor', 1, false)), 2);
  assert.equal(traitNodeCost(initial, 'strength', 1), 1);
});

void test('Blood Toll stays off unrelated card faces, but intrinsic HP costs remain visible', () => {
  const attacker = { ...createCombatant(66, 66), equipment: { rings: [], amulet: 'vr-a029' } };
  assert.deepEqual(describeCardRules('darkCloak', attacker), describeCardRules('darkCloak'));
  assert.equal(describeCardRules('darkCloak', attacker).some(line => line.includes('Blood Toll')), false);
});

void test('pausing traps does not delete prior cards, and hides the authored trap branches', () => {
  const old = createRun('traps-review', undefined, 0, 0, [], undefined, 1, ['emberTrap'], false, 52);
  const fresh = createRun('traps-review', undefined, 0, 0, [], undefined, 1, ['emberTrap'], false, current);
  assert.ok(old.deck.includes('emberTrap'));
  assert.ok(!fresh.deck.includes('emberTrap'));
  const torch = storyCurioFor('curio-the-unmade-torch')!.choices[0]!;
  const wolf = storyCurioFor('uncommon-glacier-march-wolf-at-the-window')!.choices[1]!;
  for (const choice of [torch, wolf]) {
    assert.equal(isStoryCurioChoiceVisible(old, choice), true);
    assert.equal(isStoryCurioChoiceVisible(fresh, choice), false);
    assert.equal(canChooseStoryCurio(fresh, choice), false);
  }
});
