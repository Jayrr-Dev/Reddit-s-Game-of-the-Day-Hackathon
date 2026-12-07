import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCombat } from '../../shared/game/combat.ts';
import type { HeroUnit } from '../../shared/game/types.ts';
import { seeThroughUids, type ScreenBox } from './seeThrough.ts';

// --- FIXTURES ---
/** Kari in front, a priestess right behind her, one more front unit off to the side. */
function lineUp(): HeroUnit[] {
  const state = startCombat({ hp: 100, maxHp: 100, deck: ['backhand'], heroIds: ['mammothRider', 'maren', 'maren'], seed: 1, might: 1 });
  const [rider, behind, aside] = state.heroes;
  return [
    { ...rider!, row: 'front' },
    { ...behind!, row: 'back' },
    { ...aside!, row: 'front' },
  ];
}

/** Drawn boxes: the rider's big sprite covers the priestess; the other unit stands clear. */
const boxes = (field: readonly HeroUnit[]) => {
  const byIndex: ScreenBox[] = [
    { left: 300, right: 500, top: 150, bottom: 400 },
    { left: 360, right: 440, top: 120, bottom: 260 },
    { left: 600, right: 700, top: 250, bottom: 400 },
  ];
  return (uid: number) => byIndex[field.findIndex(unit => unit.uid === uid)] ?? null;
};

// --- TESTS ---
void test('aiming at a hero behind a big front unit fades that unit only', () => {
  const field = lineUp();
  const faded = seeThroughUids(field, field[1]!.uid, () => 'legal', boxes(field));
  assert.deepEqual([...faded], [field[0]!.uid]);
});

void test('nothing fades without an aimed card or when hovering a front unit', () => {
  const field = lineUp();
  assert.equal(seeThroughUids(field, field[1]!.uid, () => 'idle', boxes(field)).size, 0);
  assert.equal(seeThroughUids(field, field[0]!.uid, () => 'legal', boxes(field)).size, 0);
  assert.equal(seeThroughUids(field, null, () => 'legal', boxes(field)).size, 0);
});
