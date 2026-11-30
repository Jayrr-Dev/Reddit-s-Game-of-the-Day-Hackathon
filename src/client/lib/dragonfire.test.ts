import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startCombat, playCard, startPlayerTurn } from '../../shared/game/combat.ts';
import { dragonfireContact, dragonfireLanes, DRAGONFIRE_FLIGHT_MS } from './dragonfire.ts';

void test('the fire spread orders actual burns by column, then from near to far', () => {
  const initial = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire'], might: 1, seed: 6 });
  const unit = initial.heroes[0]!;
  const first = unit.uid;
  const cast = playCard({ ...initial, hand: ['rainOfCoals'], energy: 3, heroes: [
    { ...unit, uid: first + 1, row: 'back', col: 0 },
    { ...unit, row: 'front', col: 0 },
    { ...unit, uid: first + 2, row: 'front', col: 1 },
    { ...unit, uid: first + 3, row: 'front', col: 2 },
  ] }, 0, first, [first, first + 3]);
  const resolved = startPlayerTurn(cast);
  assert.deepEqual(dragonfireLanes(cast, resolved), [[first, first + 1], [first + 3]]);
  assert.ok(dragonfireContact(0, 0, 2) < dragonfireContact(0, 1, 2));
  assert.ok(dragonfireContact(1, 2, 3) < DRAGONFIRE_FLIGHT_MS);
});
