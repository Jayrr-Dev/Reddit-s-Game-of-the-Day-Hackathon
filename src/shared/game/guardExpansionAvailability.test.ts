import assert from 'node:assert/strict';
import test from 'node:test';
import type { CardId } from './cards.ts';
import { CAPSTONE_COST_CONQUEST_VERSION, isConquestVersion } from './conquestAreas.ts';
import { CAPSTONE_COST_ENDLESS_VERSION, createEndless, isEndlessBattleVersion } from './endless.ts';
import { endlessDraftOffers, isSavedEndlessDraft, type EndlessDraft } from './endlessDraft.ts';
import {
  GUARD_EXPANSION_CARD_IDS, GUARD_EXPANSION_CONQUEST_VERSION, GUARD_EXPANSION_ENDLESS_VERSION,
  GUARD_EXPANSION_RANKED_DAILY_START, hasRunGuardExpansion, isGuardExpansionCard,
} from './guardExpansionAvailability.ts';
import { sinDecksetLegendaries } from './hellArtifacts.ts';
import { rankedDailyChoices, rankedDailyDraft } from './rankedDaily.ts';
import { rollOffers } from './rewards.ts';
import { createRun, runReducer } from './run.ts';
import { hashSeed } from './rng.ts';

const containsGuard = (cards: readonly CardId[]) => cards.some(isGuardExpansionCard);
const oldDay = '2026-12-08';
const seeds = Array.from({ length: 80 }, (_, i) => 'guard-release-test:' + i);

void test('the old and new signed run/draft formats remain valid', () => {
  assert.equal(GUARD_EXPANSION_CARD_IDS.length, 11);
  assert.ok(isConquestVersion(CAPSTONE_COST_CONQUEST_VERSION));
  assert.ok(isConquestVersion(GUARD_EXPANSION_CONQUEST_VERSION));
  assert.ok(isEndlessBattleVersion(CAPSTONE_COST_ENDLESS_VERSION));
  assert.ok(isEndlessBattleVersion(GUARD_EXPANSION_ENDLESS_VERSION));
  assert.equal(hasRunGuardExpansion(createEndless(oldDay, undefined, CAPSTONE_COST_ENDLESS_VERSION)), false);
  assert.equal(hasRunGuardExpansion(createEndless(oldDay, undefined, GUARD_EXPANSION_ENDLESS_VERSION)), true);
  assert.equal(hasRunGuardExpansion({ conquestVersion: GUARD_EXPANSION_CONQUEST_VERSION, rankedDaily: {}, dailyKey: oldDay }), false);
  assert.equal(hasRunGuardExpansion({ conquestVersion: GUARD_EXPANSION_CONQUEST_VERSION, rankedDaily: {}, dailyKey: GUARD_EXPANSION_RANKED_DAILY_START }), true);
  assert.ok(isSavedEndlessDraft({ number: 1, cards: [] }));
  assert.ok(isSavedEndlessDraft({ number: 1, cards: [], guardExpansion: true }));
  assert.equal(isSavedEndlessDraft({ number: 1, cards: [], guardExpansion: false }), false);
});

void test('ordinary seeded reward rerolls add the Guard set only to fresh Campaign and Endless runs', () => {
  const campaignCards = (day: string, version: typeof CAPSTONE_COST_CONQUEST_VERSION | typeof GUARD_EXPANSION_CONQUEST_VERSION) => {
    const run = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const next = runReducer({ ...run, phase: { kind: 'reward', offers: ['backhand'], goldEarned: 0, source: 'horde' } }, { type: 'rerollReward' });
    return next.phase.kind === 'reward' ? next.phase.offers : [];
  };
  assert.ok(!containsGuard(seeds.flatMap(day => campaignCards(day, CAPSTONE_COST_CONQUEST_VERSION))));
  assert.ok(containsGuard(seeds.flatMap(day => campaignCards(day, GUARD_EXPANSION_CONQUEST_VERSION))));
  const endlessCards = (enabled: boolean) => seeds.flatMap(day => rollOffers(hashSeed(day), 'champion', [], undefined, [], [], undefined, true, 10, 1, undefined, 1, false, enabled));
  assert.ok(!containsGuard(endlessCards(false)));
  assert.ok(containsGuard(endlessCards(true)));
});

void test('old Endless drafts keep their pools and new draft openings can roll Guard cards', () => {
  const draft: EndlessDraft = { number: 1, cards: [], startersApart: true };
  const drafted = (d: EndlessDraft) => seeds.flatMap(day => endlessDraftOffers(day, d).flatMap(offer => offer.cards));
  assert.ok(!containsGuard(drafted(draft)));
  assert.ok(containsGuard(drafted({ ...draft, guardExpansion: true })));
});

void test('Ranked Daily draft and copy-cap replacements respect the challenge-day cutoff', () => {
  const cards = (day: string) => rankedDailyDraft(day, ['bluntSet']).flatMap(offer => {
    const base = rankedDailyChoices(offer);
    const atCap = base.flatMap(id => [id, id]);
    return [...base, ...rankedDailyChoices(offer, atCap)];
  });
  assert.ok(!containsGuard(cards(oldDay)));
  assert.ok(containsGuard(Array.from({ length: 12 }, (_, i) => '2026-12-' + String(i + 9).padStart(2, '0')).flatMap(cards)));
});


void test('Sloth can only lend Citadel Reversal under the new Guard release rules', () => {
  const legacy = sinDecksetLegendaries('sloth', true);
  const current = sinDecksetLegendaries('sloth', true, true);
  assert.ok(!legacy.some(gift => gift.cards.includes('citadelReversal')));
  assert.equal(current.find(gift => gift.cards.includes('citadelReversal'))?.name, "Sloth’s Last Bastion");
  assert.deepEqual(current.filter(gift => !gift.cards.includes('citadelReversal')), legacy);
});
