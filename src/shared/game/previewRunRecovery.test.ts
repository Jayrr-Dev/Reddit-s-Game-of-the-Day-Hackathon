import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LATEST_CONQUEST_VERSION, localRunId } from './conquestAreas.ts';
import { restoredPreviewRecovery } from './previewRunRecovery.ts';
import { starterDeck } from './starters.ts';

const day = '2026-12-06';
const receipt = '00000000-0000-4000-8000-000000000001';
const id = localRunId(LATEST_CONQUEST_VERSION, receipt);
const baseline = {
  profile: { id, wins: 0, conquestVersion: LATEST_CONQUEST_VERSION, progressionVersion: 2, vigorVersion: 1, cardRules: 1 },
  attempt: 0,
  initialRings: { bossWins: 0, rareSlots: [] },
};
const start = { type: 'starterDeck', name: 'Mage', cards: starterDeck('Mage'), favorStarter: true } as const;

void test('preview recovery does not accept a non-death, abandon, or a claimed boss flag as proof', () => {
  assert.equal(restoredPreviewRecovery(day, id, baseline, [start]), undefined);
  assert.equal(restoredPreviewRecovery(day, id, baseline, [start, { type: 'abandon' }]), undefined);
  assert.equal(restoredPreviewRecovery(day, id, { ...baseline, run: { wonRecoveryBoss: true } }, [start]), undefined);
});

void test('preview recovery ignores unissued shapes, production IDs, and mismatched original profiles', () => {
  const log = [start, { type: 'abandon' }] as const;
  assert.equal(restoredPreviewRecovery(day, receipt, baseline, log), undefined);
  assert.equal(restoredPreviewRecovery(day, 'local-tactics-v999:' + receipt, baseline, log), undefined);
  assert.equal(restoredPreviewRecovery(day, id, { ...baseline, profile: { ...baseline.profile, id: receipt } }, log), undefined);
  assert.equal(restoredPreviewRecovery(day, id, { ...baseline, profile: { ...baseline.profile, conquestVersion: 4 } }, log), undefined);
});

