import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL_CARD_IDS, getCard, type CardId } from './cards.ts';
import { describeCard } from './describe.ts';
import { cardTargetRows, isCardTargetDetail } from './cardTargetCopy.ts';

const rows = (id: CardId) => cardTargetRows(describeCard(id), getCard(id));

void test('frontline detail sits under damage, not under movement keywords', () => {
  assert.deepEqual(rows('cinderHook'), ['Damage 8', '↳ Frontline Units', 'Backstep', 'Charge']);
});

void test('a melee Pull to all reads All Units while its swing stays on the Frontline', () => {
  assert.deepEqual(rows('warpathEdge'), ['Pull 1', '↳ All Units', 'Damage 13', '↳ Frontline Units']);
  assert.deepEqual(rows('longstrideCleave').slice(0, 4), ['Pull 1', '↳ All Units', 'Damage 8', '↳ Frontline Units']);
});

void test('cards with different targeting rules attach each detail to its own effect', () => {
  assert.deepEqual(rows('thunderAssembly'), ['Damage 6', 'Target 3', '↳ All Randomly', 'Shock 10']);
  assert.deepEqual(rows('nightshadeDance'), ['Damage 1', 'Target 9', '↳ All Randomly', 'Poison 4', 'Penetrate']);
  assert.ok(rows('processionOfKnives').includes('↳ Backline or Aloft Units'));
});

void test('Target stays a full keyword row while its qualifier sits immediately below', () => {
  assert.deepEqual(rows('stormBrand').slice(0, 3), ['Shock 10', 'Target 3', '↳ Randomly']);
  assert.deepEqual(rows('hemorrhage').slice(0, 3), ['Hex 1', 'Target 3', '↳ Randomly']);
  assert.deepEqual(rows('scatterShot'), ['Target 3', 'Damage 3', 'Reload 1']);
  assert.deepEqual(rows('winterbindArrow').slice(0, 3), ['Damage 9', 'Target 9', '↳ Randomly']);
});

void test('all printed targeting details follow a parent row across the catalog', () => {
  for (const id of ALL_CARD_IDS) {
    const printed = rows(id);
    assert.ok(!isCardTargetDetail(printed[0] ?? ''), id + ' starts with a detached target detail');
    assert.ok(printed.every(row => !/^↳ Target \d+$/.test(row)), id + ' wrongly indents the Target keyword');
  }
});
