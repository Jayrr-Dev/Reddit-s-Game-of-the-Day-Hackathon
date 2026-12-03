import assert from 'node:assert/strict';
import { test } from 'node:test';
import { characterBonuses, discardItem, equipItem, healingAmount } from './character.ts';
import { attackDamage, createCombatant, heal } from './combatant.ts';
import { CAMPAIGN_LENGTH, GLACIER_MATCH_GIRL_CONQUEST_VERSION, STORY_CURIO_PACT_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { AZRAELS_REMEMBRANCE, equipmentItem, equipmentValue, implementedEquipment } from './equipmentCatalog.ts';
import { drawCurioEvent } from './eventLibrary.ts';
import { MATCH_GIRL_ID } from './matchGirl.ts';
import { canFindMindStone, canRememberWithIronRing } from './mindStone.ts';
import { createRun, isRunAction, runReducer, type RunState } from './run.ts';
import { hashSeed } from './rng.ts';
import { STOPS_PER_REGION } from './rules.ts';

const site: AreaSite = { name: 'Final arena', map: 'Royal Court', kind: 'capital', flavour: '' };
const phase = { kind: 'sealing', source: 'champion' } as const;
const fresh = createRun('mind-stone', undefined, 0, 0, [], undefined, 1, undefined, false, GLACIER_MATCH_GIRL_CONQUEST_VERSION);
const stop = { heroIds: ['archangelMikhael' as const], site, kind: 'champion' as const };
const finalArea: RunState = { ...fresh, stop: CAMPAIGN_LENGTH * STOPS_PER_REGION, phase,
  area: { site, stop, battles: [], battle: 0, wave: 0 } };

void test('Remember Me is final-area-only, rejects missing Iron Rings, and upgrades rather than duplicates', () => {
  const remember = { type: 'mindStoneChoice', choice: 'remember' } as const;
  assert.ok(isRunAction(remember));
  assert.equal(isRunAction({ ...remember, choice: 'claim' }), false);
  assert.ok(canFindMindStone(finalArea));
  assert.equal(runReducer(fresh, remember), fresh);
  const elsewhere = { ...finalArea, stop: STOPS_PER_REGION };
  assert.equal(runReducer(elsewhere, remember), elsewhere);
  const bare = { ...finalArea, character: discardItem(finalArea.character, 'iron-ring') };
  assert.equal(canRememberWithIronRing(bare.character), false);
  assert.equal(runReducer(bare, remember), bare);
  for (const choice of ['listen', 'leave'] as const) {
    const state = runReducer(bare, { type: 'mindStoneChoice', choice });
    assert.deepEqual(state.phase, { ...phase, mindStoneChoice: choice });
    assert.equal(state.transformedIronRing, undefined);
    assert.equal(runReducer(state, remember), state);
    assert.equal(runReducer(state, { type: 'finishSealing' }).phase.kind, 'conquered');
  }
  const upgrade = runReducer(finalArea, remember);
  assert.equal(upgrade.character.inventory.some(item => item.id === 'iron-ring'), false);
  assert.equal(upgrade.character.inventory.filter(item => item.id === AZRAELS_REMEMBRANCE).length, 1);
  assert.equal(upgrade.transformedIronRing, true);
  assert.equal(upgrade.character.equipment.rings[0], AZRAELS_REMEMBRANCE);
  assert.equal(runReducer(upgrade, remember), upgrade);
  const stowed = { ...finalArea, character: equipItem(finalArea.character, 'ring', null, 0) };
  assert.equal(runReducer(stowed, remember).character.equipment.rings[0], null);
});

void test('the unlocked ring replaces Iron in future profiles with its original appearance and applies its stats once', () => {
  const veteran = createRun('earned', undefined, 0, 0, [AZRAELS_REMEMBRANCE], undefined, 1, undefined, false, GLACIER_MATCH_GIRL_CONQUEST_VERSION);
  const { character } = veteran;
  const ring = equipmentItem(AZRAELS_REMEMBRANCE);
  assert.equal(ring?.art, 'starter-iron-ring.svg');
  assert.equal(ring?.rarity, 'Legendary');
  assert.ok(!implementedEquipment.some(item => item.id === (AZRAELS_REMEMBRANCE as string)));
  assert.equal(character.inventory.filter(item => item.slot === 'ring').length, 1);
  const bare = equipItem(character, 'ring', null);
  assert.equal(characterBonuses(character.traits, character.equipment).retainEnergy - characterBonuses(bare.traits, bare.equipment).retainEnergy, 1);
  assert.equal(equipmentValue(character.equipment, 'passiveWrath'), 3);
  const attacker = { ...createCombatant(1, 200), equipment: character.equipment };
  assert.equal(attackDamage(10, attacker, 'melee') - attackDamage(10, { ...attacker, equipment: bare.equipment }, 'melee'), 3);
  assert.equal(healingAmount(100, character), 67);
  assert.equal(heal(attacker, 100).hp, 68);
  assert.equal(healingAmount(100, bare), 100);
});

void test('new runs first find The Little Match Girl only in Glacier March; legacy rolls stay global', () => {
  const tries = Array.from({ length: 256 }, (_, n) => hashSeed('match-girl-' + n));
  const canDraw = (regionName: string, version: 45 | 46) => tries.some(seed =>
    drawCurioEvent({ site, regionName, version, weightedRarity: true }, [], seed, true)?.id === MATCH_GIRL_ID);
  assert.equal(canDraw('Glacier March', GLACIER_MATCH_GIRL_CONQUEST_VERSION), true);
  assert.equal(canDraw('Gilded Lowlands', GLACIER_MATCH_GIRL_CONQUEST_VERSION), false);
  assert.equal(canDraw('Gilded Lowlands', STORY_CURIO_PACT_CONQUEST_VERSION), true);
});
