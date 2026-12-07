import assert from 'node:assert/strict';
import test from 'node:test';
import { cardDecksetBadgeOf } from './cardDecksetBadge.ts';
import { ALL_CARD_IDS, getCard } from '../../shared/game/cards.ts';
import { isActiveCard } from '../../shared/game/cardAvailability.ts';
import { ELEMENTAL_DECKSET_IDS, CORE_DECKSET_IDS } from '../../shared/game/decksetCatalog.ts';

test('Cleave shows Sharp Deckset copy rather than a generic melee description', () => {
  const badge = cardDecksetBadgeOf('cleave');
  assert.equal(badge?.id, 'meleeSet');
  assert.equal(badge.name, 'Sharp Deckset');
  assert.match(badge.blurb, /Momentum to power blade attacks/i);
});

test('story event rewards use the special Event Deckset badge', () => {
  assert.equal(cardDecksetBadgeOf('colossus')?.id, 'eventDeckset');
  assert.equal(cardDecksetBadgeOf('iceGolem')?.id, 'frostSet');
});

test('each featured set has real member cards and all Basic cards keep their original glyph', () => {
  const sets = new Set(ALL_CARD_IDS.map(id => cardDecksetBadgeOf(id)?.id));
  for (const id of [...CORE_DECKSET_IDS, ...ELEMENTAL_DECKSET_IDS]) assert.ok(sets.has(id), id);
  for (const id of ALL_CARD_IDS) {
    if (getCard(id).rarity === 'basic' || !isActiveCard(id)) assert.equal(cardDecksetBadgeOf(id), undefined, id);
  }
});
