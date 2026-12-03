import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getHero, heroWeaponOf, type HeroId } from '../../shared/game/heroes.ts';
import { selectBossEntranceAction } from './bossEntranceAction.ts';

const bossEntranceActionOf = (id: HeroId) => selectBossEntranceAction(id, getHero(id).moves, heroWeaponOf(id));

void test('boss intro uses the existing buff pose ahead of attacks', () => {
  for (const [id, name] of [
    ['holyKing', 'Royal Aegis'],
    ['heroOfTheNorth', 'Saga Shield'],
    ['archangelMikhael', 'Marshal’s Ward'],
    ['grandGriffon', 'Storm Wings'],
  ] as const) {
    const action = bossEntranceActionOf(id);
    assert.equal(action?.moveName, name);
    assert.equal(action.style, 'support');
    assert.equal(action.isBuffing, true);
  }
});

void test('boss intro falls back to an attack when no grounded buff is available', () => {
  const action = bossEntranceActionOf('envy');
  assert.equal(action?.moveName, 'Venom Spit');
  assert.equal(action.style, 'magic');
  assert.equal(action.isBuffing, undefined);
});
