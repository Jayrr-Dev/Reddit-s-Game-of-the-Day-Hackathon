import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMPAIGN_CARD_REGIONS, getCard, type CardId } from './cards.ts';
import { CARD_RELEASE_ORDER, isReleaseOrderComplete } from './cardReleases.ts';
import { endTurn, playCard, removeFallen, startCombat } from './combat.ts';
import { describeCard } from './describe.ts';
import { keepsUniqueLimit } from './unique.ts';

/** Fixed hand and generous enemy HP keep each card test isolated. */
function loadHand(hand: CardId[]) {
  const state = startCombat({ hp: 52, maxHp: 70, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  return { ...state, hand, energy: 10, heroes: state.heroes.map(unit => ({ ...unit, row: 'front' as const, hp: 100, maxHp: 100 })) };
}

void test('the new rarity group is issued once and neutral Imbues remain neutral', () => {
  assert.ok(isReleaseOrderComplete());
  assert.ok(keepsUniqueLimit(['sunspike', 'lifeThread']));
  assert.ok(!keepsUniqueLimit(['winterTithe', 'winterTithe']));
  assert.equal(getCard('mendingWax').rarity, 'epic');
  assert.equal(getCard('mendingWax').pool, 'neutral');
  assert.equal(getCard('lifeThread').pool, 'neutral');
  assert.equal(CAMPAIGN_CARD_REGIONS.groundedBolt, 2);
  assert.ok(CARD_RELEASE_ORDER.indexOf('foldingGuard') < CARD_RELEASE_ORDER.indexOf('rampartRend'));
});

void test('cheap defense and disengage use the real combat engine', () => {
  const base = loadHand(['foldingGuard', 'hookAndFade']);
  const first = playCard({ ...base, drawPile: ['clearMind'] }, 0, 0);
  assert.equal(first.player.guard, 6);
  assert.deepEqual(first.hand, ['hookAndFade', 'clearMind']);
  const retreat = playCard(first, 0, 0);
  assert.equal(retreat.player.guard, 13);
  assert.notEqual(retreat.heroes[0]?.row, 'front');
});

void test('Pin and Dispel resolve and appear on the card face', () => {
  const base = loadHand(['groundedBolt', 'unweave']);
  const uid = base.heroes[0]!.uid;
  const first = playCard(base, 0, uid);
  assert.equal(first.heroes[0]?.statuses.pin, 1);
  const protectedHero = { ...first.heroes[0]!, statuses: { ...first.heroes[0]!.statuses, protection: 2 } };
  const unbound = playCard({ ...first, heroes: [protectedHero] }, 0, uid);
  assert.equal(unbound.heroes[0]?.statuses.protection, 0);
  assert.ok(describeCard('groundedBolt').some(line => line.includes('Pin 1')));
  assert.ok(describeCard('unweave').some(line => line.includes('Dispel 1')));
});

void test('Epic mending wax heals now and places Cleanse on the selected card', () => {
  const base = loadHand(['mendingWax', 'backhand']);
  const waxed = playCard(base, 0, 0, undefined, 1);
  assert.equal(waxed.player.hp, 59);
  assert.equal(waxed.handImbues[0]?.length, 1);
  const burned = { ...waxed.player, statuses: { ...waxed.player.statuses, burn: 3 } };
  const cleansed = playCard({ ...waxed, player: burned }, 0, waxed.heroes[0]!.uid);
  assert.equal(cleansed.player.statuses.burn, 0);
});

void test('cheap Archer draft glue can deflect Mikhael’s star without taking kill credit', () => {
  const phase1 = startCombat({ campaignRules: true, hp: 950, maxHp: 950, deck: [], heroIds: ['archangelMikhael'], might: 1.3, seed: 6 });
  const changed = removeFallen({ ...phase1, heroes: phase1.heroes.map(unit => ({ ...unit, hp: 1_300 })) });
  const warning = endTurn({ ...changed, heroes: changed.heroes.map(unit => ({ ...unit, moveIndex: 3 })) });
  const star = warning.heroes.find(unit => unit.taxiarchStar);
  assert.ok(star);
  const deflected = playCard({ ...warning, energy: 3, hand: ['threadTheNeedle'] }, 0, star.uid);
  assert.ok(!deflected.heroes.some(unit => unit.taxiarchStar));
  assert.equal(deflected.slain, warning.slain);
  assert.equal(deflected.heroes[0]?.taxiarch?.rubbleCol, warning.heroes[0]?.col);
});
