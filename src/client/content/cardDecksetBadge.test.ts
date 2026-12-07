import assert from 'node:assert/strict';
import test from 'node:test';
import { cardDecksetBadgeOf } from './cardDecksetBadge.ts';
import { ALL_CARD_IDS, getCard } from '../../shared/game/cards.ts';
import { isActiveCard } from '../../shared/game/cardAvailability.ts';
import { ELEMENTAL_DECKSET_IDS, CORE_DECKSET_IDS } from '../../shared/game/decksetCatalog.ts';

void test('Cleave shows Sharp Deckset copy rather than a generic melee description', () => {
  const badge = cardDecksetBadgeOf('cleave');
  assert.equal(badge?.id, 'meleeSet');
  assert.equal(badge.name, 'Sharp Deckset');
  assert.match(badge.blurb, /Momentum to power blade attacks/i);
});

void test('story event and quest rewards use different corner icons and descriptions', () => {
  const event = cardDecksetBadgeOf('colossus');
  const quest = cardDecksetBadgeOf('goldenApple');
  assert.equal(event?.id, 'eventDeckset');
  assert.equal(event?.name, 'Event Reward Deckset');
  assert.match(event.blurb, /Story events/);
  assert.equal(quest?.id, 'questRewardsPlaytest');
  assert.equal(quest?.name, 'Quest Reward Deckset');
  assert.match(quest.blurb, /finishing quests/);
  assert.equal(cardDecksetBadgeOf('reedSickle')?.id, 'eventDeckset');
  assert.equal(cardDecksetBadgeOf('iceGolem')?.id, 'eventDeckset');
});

void test('each featured set has real member cards and active Basic cards show the Starter Set', () => {
  const sets = new Set(ALL_CARD_IDS.map(id => cardDecksetBadgeOf(id)?.id));
  for (const id of [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]) assert.ok(sets.has(id), id);
  for (const id of ALL_CARD_IDS) {
    if (!isActiveCard(id)) assert.equal(cardDecksetBadgeOf(id), undefined, id);
    else if (getCard(id).rarity === 'basic') assert.equal(cardDecksetBadgeOf(id)?.id, 'starterSet', id);
  }
});
