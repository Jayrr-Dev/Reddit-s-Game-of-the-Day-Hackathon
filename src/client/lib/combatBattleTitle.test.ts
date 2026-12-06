import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTrialBattle } from '../../shared/game/battleTrials.ts';
import { combatBattleTitle } from './combatBattleTitle.ts';

void test('combat HUD uses the route trial name on every wave', () => {
  const gauntlet = buildTrialBattle('gauntlet', 3, 4242);
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 0, true), 'Gauntlet · Wave 1/5');
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 1, true), 'Gauntlet · Wave 2/5');
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 4, true), 'Gauntlet · Wave 5/5');
  assert.equal(combatBattleTitle(buildTrialBattle('challenge', 3, 4242), 0, 1, 0, true), 'Challenge · Wave 1/1');
  assert.equal(combatBattleTitle(buildTrialBattle('siege', 3, 4242), 0, 1, 0, true), 'Siege · Wave 1/10');
  assert.equal(combatBattleTitle({ waves: gauntlet.waves }, 0, 1, 0, true), 'Skirmish · Wave 1/5');
});
