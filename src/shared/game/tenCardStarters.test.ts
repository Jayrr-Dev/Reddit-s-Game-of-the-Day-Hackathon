import assert from 'node:assert/strict';
import { test } from 'node:test';
import { starterDeck, starterNames, validStarter } from './starters.ts';
import { createRun, isRunAction, runReducer } from './run.ts';
import { REGION_ARRIVAL_HEAL_CONQUEST_VERSION, SLOW_RECOVERY_MAGE_CONQUEST_VERSION, TEN_CARD_STARTERS_CONQUEST_VERSION } from './conquestAreas.ts';
import { currentDecksOnly, isPlayerBuild, defaultBuild } from './playerBuild.ts';
import type { CardId } from './cards.ts';

const count = (deck: readonly CardId[], id: CardId) => deck.filter(card => card === id).length;

void test('new starter decks hold 10 cards: Warrior and Hexer drop a Bash, Mage an Arcane Bolt, Archer Arrow Rain and a Bolt Shot', () => {
  for (const name of starterNames) assert.equal(starterDeck(name).length, 10, name);
  assert.equal(count(starterDeck('Warrior'), 'backhand'), count(starterDeck('Warrior', true, false), 'backhand') - 1);
  assert.equal(count(starterDeck('Hexer'), 'backhand'), 0);
  assert.equal(count(starterDeck('Mage'), 'arcaneBolt'), count(starterDeck('Mage', true, false), 'arcaneBolt') - 1);
  const archer = starterDeck('Archer');
  assert.equal(count(archer, 'arrowRain'), 0);
  assert.equal(count(archer, 'boltShot'), 1);
});

void test('10-card starters apply from their Conquest version; older runs keep 11-card decks', () => {
  for (const name of starterNames) {
    // The 10-card shape as issued at v131 (before the Mage's Slow Recovery swap).
    const short = starterDeck(name, true, true, false);
    const legacy = starterDeck(name, true, false);
    assert.equal(legacy.length, 11);
    assert.ok(validStarter(name, short, true, true, false));
    assert.equal(validStarter(name, legacy), false);
    assert.ok(validStarter(name, legacy, true, false));
    // Both shapes still parse, so older logs replay.
    assert.ok(isRunAction({ type: 'starterDeck', name, cards: short }));
    assert.ok(isRunAction({ type: 'starterDeck', name, cards: legacy }));
    const fresh = createRun('ten', undefined, 0, 0, [], undefined, 1, undefined, false, TEN_CARD_STARTERS_CONQUEST_VERSION);
    assert.deepEqual(runReducer(fresh, { type: 'starterDeck', name, cards: short }).deck, short);
    assert.equal(runReducer(fresh, { type: 'starterDeck', name, cards: legacy }), fresh);
    const older = createRun('ten', undefined, 0, 0, [], undefined, 1, undefined, false, REGION_ARRIVAL_HEAL_CONQUEST_VERSION);
    assert.deepEqual(runReducer(older, { type: 'starterDeck', name, cards: legacy }).deck, legacy);
  }
});

void test('a saved 11-card deck keeps the profile valid but is dropped for the default', () => {
  const saved = { ...defaultBuild(), decks: { Archer: starterDeck('Archer', true, false), Mage: starterDeck('Mage') } };
  assert.ok(isPlayerBuild(saved));
  assert.deepEqual(currentDecksOnly(saved).decks, { Mage: starterDeck('Mage') });
});

void test('the Mage starter swaps Rime Salvo for Slow Recovery from its Conquest version; older runs keep Rime Salvo', () => {
  const mage = starterDeck('Mage');
  const before = starterDeck('Mage', true, true, false);
  assert.equal(mage.length, 10);
  assert.equal(count(mage, 'frostBolt'), 0);
  assert.equal(count(mage, 'slowRecovery'), 1);
  assert.deepEqual(before.map(id => id === 'frostBolt' ? 'slowRecovery' : id), mage);
  assert.ok(validStarter('Mage', mage));
  assert.equal(validStarter('Mage', before), false);
  assert.ok(isRunAction({ type: 'starterDeck', name: 'Mage', cards: before }));
  const fresh = createRun('heal', undefined, 0, 0, [], undefined, 1, undefined, false, SLOW_RECOVERY_MAGE_CONQUEST_VERSION);
  assert.deepEqual(runReducer(fresh, { type: 'starterDeck', name: 'Mage', cards: mage }).deck, mage);
  assert.equal(runReducer(fresh, { type: 'starterDeck', name: 'Mage', cards: before }), fresh);
  const older = createRun('heal', undefined, 0, 0, [], undefined, 1, undefined, false, TEN_CARD_STARTERS_CONQUEST_VERSION);
  assert.deepEqual(runReducer(older, { type: 'starterDeck', name: 'Mage', cards: before }).deck, before);
  assert.equal(runReducer(older, { type: 'starterDeck', name: 'Mage', cards: mage }), older);
  // Other classes are untouched.
  for (const name of starterNames) if (name !== 'Mage') assert.deepEqual(starterDeck(name), starterDeck(name, true, true, false));
});
