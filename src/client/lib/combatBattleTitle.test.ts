import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTrialBattle } from '../../shared/game/battleTrials.ts';
import { combatBattleTitle, combatWaveProgress } from './combatBattleTitle.ts';

void test('combat HUD uses the route trial name on every wave', () => {
  const gauntlet = buildTrialBattle('gauntlet', 3, 4242);
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 0, true), 'Gauntlet · Wave 1/5');
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 1, true), 'Gauntlet · Wave 2/5');
  assert.equal(combatBattleTitle(gauntlet, 0, 1, 4, true), 'Gauntlet · Wave 5/5');
  assert.equal(combatBattleTitle(buildTrialBattle('challenge', 3, 4242), 0, 1, 0, true), 'Challenge · Wave 1/1');
  assert.equal(combatBattleTitle(buildTrialBattle('siege', 3, 4242), 0, 1, 0, true), 'Siege · Wave 1/10');
  assert.equal(combatBattleTitle({ waves: gauntlet.waves }, 0, 1, 0, true), 'Skirmish · Wave 1/5');
});

void test('combat wave diamonds derive danger from each lineup, not its position', () => {
  const waves = [
    { name: 'Opening', heroIds: ['squire', 'ballista'] },
    { name: 'Reinforcements', heroIds: ['squire'] },
    { name: 'Commander', heroIds: ['holt'] },
    { name: 'Finale', heroIds: ['holyKing'] },
  ] as const;
  const progress = combatWaveProgress({ trial: 'siege', waves }, 0, 1, 1, true);
  assert.deepEqual(progress, {
    encounter: 'Siege',
    waveIndex: 1,
    waveName: 'Reinforcements',
    composition: '1 Grunt',
    difficulties: ['very-hard', 'standard', 'hard', 'boss'],
  });
  assert.equal(combatWaveProgress({ waves }, 0, 1, 0, false).difficulties.length, waves.length);
});

void test('the Skirmish dot describes the selected wave using rank counts', () => {
  const progress = combatWaveProgress({ waves: [
    { name: 'Ambush', heroIds: ['squire', 'squire', 'holt'] },
  ] }, 0, 1, 0, true);
  assert.equal(progress.encounter, 'Skirmish');
  assert.equal(progress.composition, '2 Grunts · 1 Officer');
});

void test('every battle type shows composition for the current wave only', () => {
  const waves = [
    { name: 'Opening', heroIds: ['squire'] },
    { name: 'Reinforcements', heroIds: ['squire', 'squire', 'holt'] },
  ] as const;
  for (const trial of ['challenge', 'gauntlet', 'siege'] as const) {
    const battle = { trial, waves };
    assert.equal(combatWaveProgress(battle, 0, 1, 0, true).composition, '1 Grunt');
    assert.equal(combatWaveProgress(battle, 0, 1, 1, true).composition, '2 Grunts · 1 Officer');
  }
});