import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AreaMapNode } from '../../../shared/game/areaMap.ts';
import type { AreaBattle } from '../../../shared/game/conquestAreas.ts';
import { mapBattleIcon } from './mapBattleIcon.ts';

const node: AreaMapNode = { id: 'fixture', label: 'Encounter', kind: 'battle', x: 50, y: 40, battle: 0 };
const fight: AreaBattle = { finish: 'elite', rooms: 0, secrets: 0, waves: [{ name: 'Guard', heroIds: ['squire'], might: 1 }] };

void test('local lane and main encounter markers use their battle type, not a generic sword', () => {
  for (const trial of ['siege', 'gauntlet', 'challenge'] as const) {
    const battle: AreaBattle = { ...fight, trial };
    const guard: AreaMapNode = { ...node, kind: 'skirmish', skirmish: battle };
    assert.equal(mapBattleIcon(guard, fight), trial);
    assert.equal(mapBattleIcon({ ...guard, closed: true }, fight), trial, 'closed keeps the silhouette');
    assert.equal(mapBattleIcon({ ...guard, visited: true }, fight), trial, 'cleared keeps the silhouette');
    assert.equal(mapBattleIcon(node, battle), trial);
  }
  for (const openingGuard of ['patrol', 'ambush'] as const)
    assert.equal(mapBattleIcon({ ...node, kind: 'skirmish', skirmish: { ...fight, openingGuard } }, fight), openingGuard);
  assert.equal(mapBattleIcon({ ...node, kind: 'skirmish' }, fight), 'skirmish');
});

void test('city approaches get their own announced trial, without affecting boss or normal tier art', () => {
  assert.equal(mapBattleIcon({ ...node, approach: 0, label: 'Siege' }, { ...fight, trial: 'gauntlet' }), 'siege');
  assert.equal(mapBattleIcon({ ...node, approach: 1, label: 'Gauntlet' }, { ...fight, trial: 'siege' }), 'gauntlet');
  assert.equal(mapBattleIcon({ ...node, approach: 0, label: 'Challenge' }, undefined), 'challenge');
  assert.equal(mapBattleIcon({ ...node, approach: 0, label: 'Side Street Ambush' }, undefined), 'ambush');
  assert.equal(mapBattleIcon({ ...node, approach: 1, label: 'Toll Watch' }, undefined), 'skirmish');
  assert.equal(mapBattleIcon(node, { ...fight, finish: 'location-boss', trial: 'siege' }), 'grand');
  assert.equal(mapBattleIcon(node, { ...fight, villageStage: 'patrol' }), 'patrol');
  assert.equal(mapBattleIcon(node, { ...fight, waves: Array(8).fill(fight.waves[0]) }), 'regimental');
  assert.equal(mapBattleIcon(node, fight), 'skirmish');
  assert.equal(mapBattleIcon({ ...node, kind: 'curio', label: 'Ambush' }, fight), undefined);
});

