import assert from 'node:assert/strict';
import test from 'node:test';
import { TYRELL_MOVES } from '../../shared/game/tyrell.ts';
import { nextTyrellFootworkSide, tyrellClipMs, tyrellClipOf, tyrellFootworkKeyframes, tyrellFramePosition, type TyrellFootworkSide } from './tyrellMotion.ts';

void test('all authored Tyrell reactions end at a held pose and impact only on frame boundaries', () => {
  for (const move of Object.values(TYRELL_MOVES)) {
    if (move === TYRELL_MOVES.measuredRetreat) continue; // Existing retreat motion, no sword contact clip.
    const clip = tyrellClipOf(move)!;
    assert.ok(clip.holds.length >= 4);
    assert.ok(clip.holds.at(-1)! >= 100);
    const offsets = clip.holds.map((_, i) => clip.holds.slice(0, i).reduce((a, b) => a + b, 0));
    for (const contact of clip.contacts) assert.ok(offsets.includes(contact), `${move} contact ${contact}`);
    assert.ok(tyrellClipMs(clip) > clip.contacts.at(-1)!);
    if (clip.travelAt !== undefined) {
      assert.ok(offsets.includes(clip.travelAt), `${move} advance starts on an authored frame`);
      assert.ok(clip.travelAt < clip.contacts[0]!);
    }
  }
  assert.equal(tyrellClipOf(TYRELL_MOVES.doubleSwing)?.contacts.length, 2);
  assert.equal(tyrellClipOf('constructor'), undefined);
  assert.equal(tyrellFramePosition(4, 2), '50% 100%');
});

void test('Tyrell steps to alternating flanks and recovers to the same anchor within each clip', () => {
  const sides: TyrellFootworkSide[] = [];
  for (const move of [TYRELL_MOVES.leftSwing, TYRELL_MOVES.doubleSwing, TYRELL_MOVES.chargingAttack, TYRELL_MOVES.riposte]) {
    const side = nextTyrellFootworkSide(sides.at(-1));
    sides.push(side);
    const clip = tyrellClipOf(move)!;
    const frames = tyrellFootworkKeyframes(clip, side);
    assert.equal(frames.length, clip.contacts.length + 2);
    assert.equal(frames[0]?.transform, 'translateX(0%)');
    assert.equal(frames.at(-1)?.transform, 'translateX(0%)');
    assert.deepEqual(frames.map(frame => frame.offset), [0, ...clip.contacts.map(contact => contact / tyrellClipMs(clip)), 1]);
    assert.ok(frames.slice(1, -1).every(frame => frame.transform === (side === -1 ? 'translateX(-18%)' : 'translateX(18%)')));
  }
  assert.deepEqual(sides, [-1, 1, -1, 1]);
});
