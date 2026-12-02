import assert from 'node:assert/strict';
import { EVENT_REVIEW_DRAFTS, villainChoiceOutcome } from './eventReviewDrafts.ts';
import { test } from 'node:test';
import type { DevEvent } from '../../../../shared/game/eventLibrary.ts';
import { EVENT_RARITY_ODDS, rollEventRarity } from '../../../../shared/game/eventRarity.ts';

function entry(rarity: DevEvent['rarity'], type: DevEvent['type'] = 'Region', id: string = rarity): DevEvent {
  return { id, title: id, rarity, type, description: '', art: '', choices: [] };
}

void test('event rarity weights are exactly 35/23/18/14/10', () => {
  const all = EVENT_RARITY_ODDS.map(([tier]) => entry(tier));
  const counts = all.map(event => [event.rarity, 0] as const);
  const hits = new Map<DevEvent['rarity'], number>(counts);
  for (let index = 0; index < 100; index++) {
    const { event } = rollEventRarity(all, (index + .5) / 100, 0);
    assert.ok(event);
    hits.set(event.rarity, (hits.get(event.rarity) ?? 0) + 1);
  }
  assert.deepEqual([...hits], EVENT_RARITY_ODDS);
});

void test('missing tiers fall down and fixed or triggered events cannot roll', () => {
  const common = entry('Common');
  const secret = entry('Legendary', 'Triggered');
  const fixed = entry('Common', 'Area');
  assert.deepEqual(rollEventRarity([secret, fixed, common], .9999, 0), { tier: 'Legendary', event: common });
  assert.deepEqual(rollEventRarity([secret, fixed], 0, 0), { tier: 'Common' });
  assert.deepEqual(rollEventRarity([entry('Rare')], 0, 0), { tier: 'Common' });
});

void test('the second roll selects a different event within the same tier', () => {
  const first = entry('Common', 'Global', 'Global common');
  const second = entry('Common', 'Region', 'Region common');
  assert.equal(rollEventRarity([first, second], .1, .49).event, first);
  assert.equal(rollEventRarity([first, second], .1, .5).event, second);
});

void test('each regional review pool rolls its Legendary preview 10% of the time', () => {
  const regional = EVENT_REVIEW_DRAFTS.filter(event => event.type === 'Region');
  const regions = new Set(regional.map(event => event.location));
  assert.equal(regions.size, 9);
  for (const region of regions) {
    const pool = regional.filter(event => event.location === region);
    assert.ok(pool.length >= 5, region);
    assert.equal(pool.filter(event => event.rarity === 'Legendary').length, 1, region);
    const draws = Array.from({ length: 1000 }, (_, i) => rollEventRarity(pool, (i + .5) / 1000, .5));
    assert.equal(draws.filter(draw => draw.event?.rarity === 'Legendary').length, 100, region);
  }
});

void test('the apple preview hides its reward and reveals separate trade and theft outcomes', () => {
  const id = 'global-draft-shinigamis-apple';
  const event = EVENT_REVIEW_DRAFTS.find(candidate => candidate.id === id);
  assert.ok(event);
  assert.doesNotMatch(JSON.stringify(event), /Realm Apple/);
  assert.deepEqual(event.choices.map(choice => choice.label), ['Offer the apple', 'Steal the notebook', 'Leave']);
  assert.match(villainChoiceOutcome(id, 0) ?? '', /Realm Apple/);
  assert.match(villainChoiceOutcome(id, 1) ?? '', /ink will not come off/);
});
