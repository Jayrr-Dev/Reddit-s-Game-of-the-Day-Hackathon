import assert from 'node:assert/strict';
import test from 'node:test';
import { createSandboxWith } from '../../shared/game/sandbox.ts';
import { TYRELL_ID, TYRELL_MOVES } from '../../shared/game/tyrell.ts';
import { tyrellFootworkSide, TYRELL_PARRY_MS, tyrellClipMs, tyrellClipOf, tyrellFootworkKeyframes, tyrellFramePosition,
  tyrellParryClips, tyrellParryKeyframes } from './tyrellMotion.ts';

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

void test('Tyrell picks an open flank, breaking a centered tie 50/50', () => {
  const [tyrell] = createSandboxWith(7, [TYRELL_ID], true).heroes;
  const unit = { ...tyrell!, col: 1 };
  const blocker = { ...unit, uid: unit.uid + 1, col: 0 };
  assert.equal(tyrellFootworkSide(unit, [unit], .4999), -1);
  assert.equal(tyrellFootworkSide(unit, [unit], .5), 1);
  assert.equal(tyrellFootworkSide(unit, [unit, blocker], 0), 1);
  assert.equal(tyrellFootworkSide(unit, [unit, { ...blocker, col: 2 }], .99), -1);
  assert.equal(tyrellFootworkSide(unit, [unit, blocker, { ...blocker, uid: blocker.uid + 1, col: 2 }], 0), undefined);
  const edge = { ...unit, col: 0 };
  assert.equal(tyrellFootworkSide(edge, [edge, { ...blocker, col: 2 }], 0), 1);
  assert.equal(tyrellFootworkSide({ ...unit, statuses: { ...unit.statuses, pin: 1 } }, [unit], 0), undefined);
});

void test('Tyrell travels one projected column, holds across both contacts, and returns to his anchor', () => {
  const clip = tyrellClipOf(TYRELL_MOVES.doubleSwing)!;
  for (const side of [-1, 1] as const) {
    const frames = tyrellFootworkKeyframes(clip, side, 82);
    assert.deepEqual(frames.map(frame => frame.offset), [0, ...clip.contacts.map(contact => contact / tyrellClipMs(clip)), 1]);
    assert.deepEqual(frames.map(frame => frame.translate), ['0% 0', side * 82 + '% 0', side * 82 + '% 0', '0% 0']);
  }
});

void test('Tyrell alternates high and low poses only on confirmed parry counter increments', () => {
  assert.deepEqual(tyrellParryClips(0, 0), []);
  assert.deepEqual(tyrellParryClips(1, 1), []);
  assert.deepEqual(tyrellParryClips(2, 0), []);
  assert.deepEqual(tyrellParryClips(0, 1), ['parry-high']);
  assert.deepEqual(tyrellParryClips(1, 2), ['parry-low']);
  assert.deepEqual(tyrellParryClips(2, 5), ['parry-high', 'parry-low', 'parry-high']);
});

void test('batched parries play each three-cel reaction in order, then reveal the base figure', () => {
  const frames = tyrellParryKeyframes(['high.webp', 'low.webp']);
  assert.equal(TYRELL_PARRY_MS, 220);
  assert.deepEqual(frames.slice(0, -1).map(frame => frame.backgroundPosition),
    ['0% 0%', '50% 0%', '100% 0%', '0% 0%', '50% 0%', '100% 0%']);
  assert.deepEqual(frames.slice(0, -1).map(frame => frame.backgroundImage),
    [...Array(3).fill('url("high.webp")'), ...Array(3).fill('url("low.webp")')]);
  assert.equal(frames[3]?.offset, .5);
  assert.deepEqual(frames.at(-1), { offset: 1, opacity: 0 });
});
