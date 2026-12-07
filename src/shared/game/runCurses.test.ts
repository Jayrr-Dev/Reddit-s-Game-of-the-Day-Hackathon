import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import { createRun } from './run.ts';
import { activeRunCurses } from './runCurses.ts';
import { grantStoryCurioModifier } from './storyCurioTimedModifiers.ts';
import { WORLD_CURSES } from './worldCurses.ts';

const run = () => createRun('curses', undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION);

void test('a fresh run has no curses', () => {
  assert.deepEqual(activeRunCurses(run()), []);
});

void test('lists World Curses, Sin curses and timed drawbacks with how long they last', () => {
  const world = WORLD_CURSES[0];
  const timed = grantStoryCurioModifier(grantStoryCurioModifier(undefined, 'legendary-toll', 'guardGained', -25, { kind: 'run' }),
    'some-curio', 'meleeDamage', -10, { kind: 'fights', count: 2 });
  const blessing = grantStoryCurioModifier(timed, 'kind-curio', 'meleeDamage', 10, { kind: 'fights', count: 2 });
  const curses = activeRunCurses({ ...run(), storyCurioCurses: [world.id], artifacts: ['pride-champion'], storyCurioModifiers: blessing });
  assert.deepEqual(curses.map(curse => [curse.name, curse.duration]), [
    [world.name, 'This run'],
    ["Champion's Bearing", 'This run'],
    ['Legendary toll', 'This run'],
    ['Lingering drawback', '2 more fights'],
  ]);
  assert.deepEqual(curses[1]!.effects, ['+25% Melee damage', '−20% Guard gained']);
  assert.equal(curses[1]!.source, "Pride's gift");
});
