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

void test('missing tiers fall down, then up, and fixed or triggered events cannot roll', () => {
  const common = entry('Common');
  const secret = entry('Legendary', 'Triggered');
  const fixed = entry('Common', 'Area');
  assert.deepEqual(rollEventRarity([secret, fixed, common], .9999, 0), { tier: 'Legendary', event: common });
  assert.deepEqual(rollEventRarity([secret, fixed], 0, 0), { tier: 'Common' });
  const rare = entry('Rare');
  // With no Common left, the roll climbs to the next tier that still has an event.
  assert.deepEqual(rollEventRarity([rare], 0, 0), { tier: 'Common', event: rare });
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

void test('Forbidden Fruit replaces the obsolete Shinigami draft', () => {
  assert.ok(!EVENT_REVIEW_DRAFTS.some(candidate => candidate.id === 'global-draft-shinigamis-apple'));
});

void test('six villain previews keep the exit and reveal the sinister result only after selection', () => {
  const labels = [
    'Ring his bell', 'Feed the star its keeper', 'Turn him over to Heaven',
    'Bind the halo to his shadow', "Lay down the teller's coin", 'Steal her reflection',
  ];
  for (const label of labels) {
    const event = EVENT_REVIEW_DRAFTS.find(candidate => candidate.choices.some(choice => choice.label === label));
    assert.ok(event, label);
    assert.equal(event.choices.length, 4, label);
    assert.equal(event.choices[2]?.label, label);
    assert.match(event.choices[3]?.label ?? '', /^(Leave|Walk away)$/);
    const outcome = villainChoiceOutcome(event.id, 2);
    assert.ok(outcome, label);
    assert.ok(!JSON.stringify(event).includes(outcome), label);
    assert.notEqual(outcome, villainChoiceOutcome(event.id, 3), label);
  }
});

void test('draft previews hide payoffs until a choice is made and keep known costs visible', () => {
  const draft = (slug: string) => EVENT_REVIEW_DRAFTS.find(event => event.id.endsWith(slug))!;
  assert.equal(draft("the-copper-hare").choices[0]?.detail, "Its copper ears are warm.");
  assert.match(villainChoiceOutcome(draft("the-copper-hare").id, 0) ?? "", /Gold/);
  assert.equal(draft("the-wind-harp").choices[1]?.detail, "The wind catches the hem of your coat.");
  assert.match(villainChoiceOutcome(draft("the-wind-harp").id, 1) ?? "", /Movement card/);
  assert.match(draft("cracked-halo").choices[1]?.detail ?? "", /Spend 10% of max HP \(nonlethal\)\.$/);
  assert.doesNotMatch(JSON.stringify(draft("cracked-halo")), /Halo Ash|Mended Halo|Guard|Might/);
  assert.match(draft("two-fortunes").choices[0]?.detail ?? "", /Pay 15 Gold\.$/);
  assert.doesNotMatch(JSON.stringify(draft("two-fortunes")), /extra draw|extra Energy/);
  assert.match(draft("the-pilgrim-who-turned-back").choices[0]?.detail ?? "", /Spend 10 Gold on supplies\.$/);
  assert.doesNotMatch(JSON.stringify(draft("the-pilgrim-who-turned-back")), /compass|Artifact|reroll/);
  for (const event of EVENT_REVIEW_DRAFTS) for (const [index, choice] of event.choices.entries()) {
    assert.ok(choice.detail?.trim(), event.id + ": " + choice.label);
    assert.doesNotMatch(choice.detail, /\b(?:gain|receive|earn|recover|unlock|extra|reward|run-only|artifact)\b/i, event.id);
    assert.equal(typeof villainChoiceOutcome(event.id, index), "string", event.id);
  }
});
