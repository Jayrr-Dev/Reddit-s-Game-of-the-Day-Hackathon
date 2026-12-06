import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HELL_HOST_IDS, hellGiftOffers, pickHellHost } from './hellArtifacts.ts';
import { hellOpeningFollowUp, hellOpeningImpatientLine, hellOpeningLine } from './sinOpeningDialogue.ts';

void test('legacy lairs keep the original line and an expanded lair is stable for a given run', () => {
  for (const host of HELL_HOST_IDS) {
    const original = 'Original line for ' + host;
    const seed = 'same-run';
    assert.equal(hellOpeningLine(host, seed, original, false), original);
    assert.equal(hellOpeningLine(host, seed, original, true), hellOpeningLine(host, seed, original, true));
  }
});

void test('all six expanded lairs can still select their original welcome and reach every new line', () => {
  const newLines = new Set<string>();
  for (const host of HELL_HOST_IDS) {
    const original = 'Original line for ' + host;
    const lines = new Set(Array.from({ length: 512 }, (_, i) => hellOpeningLine(host, 'run-' + i, original, true)));
    // Pride carries six extra homage lines on top of the usual six.
    assert.equal(lines.size, host === 'pride' ? 13 : 7, host);
    assert.ok(lines.delete(original));
    for (const line of lines) {
      assert.ok(!newLines.has(line), line);
      newLines.add(line);
      assert.ok(line.length <= 100, line);
    }
  }
});

void test('choosing a welcome does not consume the host or gift rolls', () => {
  const seed = 'same-gifts';
  const host = pickHellHost(seed);
  const offers = hellGiftOffers(seed, [], [], true, true);
  hellOpeningLine(host, seed, 'Original', true);
  assert.equal(pickHellHost(seed), host);
  assert.deepEqual(hellGiftOffers(seed, [], [], true, true), offers);
});

void test('each Sin has a distinct follow-up and three deterministic impatient lines', () => {
  const followUps = new Set(HELL_HOST_IDS.map(hellOpeningFollowUp));
  assert.equal(followUps.size, 6);
  for (const host of HELL_HOST_IDS) {
    const sample = hellOpeningImpatientLine(host, 'test');
    assert.equal(sample, hellOpeningImpatientLine(host, 'test'));
    const lines = new Set(Array.from({ length: 512 }, (_, i) => hellOpeningImpatientLine(host, 'run-' + i)));
    assert.equal(lines.size, 3, host);
    assert.ok(!lines.has(hellOpeningFollowUp(host)));
  }
});

void test('Sin lair dialogue addresses the player by title rather than by name', () => {
  for (const host of HELL_HOST_IDS) {
    const lines = new Set([hellOpeningFollowUp(host)]);
    for (let i = 0; i < 128; i++) {
      lines.add(hellOpeningLine(host, 'title-' + i, 'Welcome, Sin Lord.', true));
      lines.add(hellOpeningImpatientLine(host, 'title-' + i));
    }
    for (const line of lines) assert.doesNotMatch(line, /\b(?:Wrath|Wraith)\b/i);
  }
});
