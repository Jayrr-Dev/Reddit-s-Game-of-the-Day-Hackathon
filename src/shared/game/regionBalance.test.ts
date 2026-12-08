import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regionBattleXp, REGION_BALANCE } from './regionBalance.ts';
import { bonusXpFromVictoryScore, goldFromVictoryScore, scoreForVictory } from './gold.ts';
import { XP_PER_VICTORY } from './rules.ts';
import { CAMPAIGN_CARD_REGIONS } from './cards.ts';
import { rollOffers, rollStoryPreviewOffers } from './rewards.ts';
import { hashSeed } from './rng.ts';
import { restoreEndlessProfile } from './endless.ts';

void test('campaign challenge and regional XP follow the nine-region ladder', () => {
  assert.deepEqual(REGION_BALANCE.map(region => region.challenge), [6, 14, 23, 32, 42, 52, 63, 74, 85]);
  assert.equal(regionBattleXp(0, 3, 5), 85);
  assert.equal(regionBattleXp(1, 12, 10), 560);
  assert.equal(regionBattleXp(1, 13, 5), 238);
  assert.equal(regionBattleXp(1, 30, 5), 28);
  assert.equal(regionBattleXp(8, 83, 15), 6870);
  assert.equal(REGION_BALANCE[8].bossMight, 1.146);
});

void test('campaign battle earnings survive saved replay without changing Gold or legacy XP', () => {
  for (const xp of [9, 85, 100, 238, 6870]) {
    const score = scoreForVictory(127, 15, xp);
    assert.equal(goldFromVictoryScore(score), 127);
    assert.equal(bonusXpFromVictoryScore(score) + XP_PER_VICTORY, xp);
  }
  assert.equal(bonusXpFromVictoryScore(scoreForVictory(127, 15)), 200);
  assert.equal(restoreEndlessProfile({ wins: 1, bonusXp: -15, edits: [] })?.bonusXp, -15);
});

void test('campaign card counters reach rewards at their region without changing legacy pools', () => {
  const drops = (region?: number) => Array.from({ length: 100 }, (_, seed) =>
    rollOffers(hashSeed('campaign-card-test:' + seed), 'champion', [], undefined, [], [], undefined, false, 15, 0, region)).flat();
  assert.ok(drops().every(id => CAMPAIGN_CARD_REGIONS[id] === undefined));
  const early = drops(0);
  assert.ok(early.includes('thawingSalve'));
  assert.ok(!early.includes('sunderingBlow'));
  assert.ok(drops(8).includes('sunderingBlow'));
  // The Story preview can offer Epic cards; legacy rolls do not have that tier.
  const preview = (region: number) => Array.from({ length: 100 }, (_, seed) =>
    rollStoryPreviewOffers(hashSeed('campaign-card-test:' + seed), 'champion', region)).flat();
  assert.ok(!preview(5).includes('crownOfCinders'));
  assert.ok(preview(6).includes('crownOfCinders'));
});
