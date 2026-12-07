import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endTurn, plannedHeroMove, startCombat } from './combat.ts';
import { describeHeroIntent } from './describe.ts';
import type { CombatState } from './types.ts';

// --- FIXTURES ---
const GLACIER_MARCH = 1;

/** A Glacier March Mammoth Rider (Kari's line) across the field from a sturdy villain. */
function mammoth(): CombatState {
  const state = startCombat({ hp: 800, maxHp: 800, deck: ['backhand'], heroIds: ['mammothRider'], seed: 3, might: 1,
    mountedTactics: true, regionalMoveRegion: GLACIER_MARCH });
  return { ...state, waveArrival: false, heroes: state.heroes.map(unit => ({ ...unit, row: 'back' as const })) };
}

// --- TESTS ---
void test('a mounted charge previews the Momentum it gains before the strike lands', () => {
  let state = mammoth();
  for (let turn = 0; turn < 8; turn++) {
    const rider = state.heroes[0]!;
    const move = plannedHeroMove(rider, state.heroes)?.move;
    if (move?.effects.some(effect => effect.kind === 'advanceSelf' && effect.mountedCharge) && rider.statuses.pin <= 0) {
      const attack = describeHeroIntent(rider, state.heroes, 0, state.player).intents.find(intent => intent.kind === 'attack');
      const after = endTurn({ ...state, player: { ...state.player, guard: 0 }, hand: [] });
      assert.equal(String(state.player.hp - after.player.hp), attack?.text, 'the chip matches the hit (Kari showed 17, hit 25)');
      return;
    }
    state = { ...endTurn({ ...state, hand: [] }), player: { ...state.player } };
  }
  assert.fail('the rider never charged');
});
