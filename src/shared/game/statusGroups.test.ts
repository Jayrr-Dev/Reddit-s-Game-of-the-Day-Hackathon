// --- STATUS GROUPS: which Mechanics library heading each status sits under ---
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, STATUS_GROUP_LABEL } from './describe.ts';

void test('elemental statuses get their own Elemental group, out of Afflictions', () => {
  assert.equal(STATUS_GROUP_LABEL.elemental, 'Elemental');
  for (const label of ['Burn', 'Frost', 'Shock'])
    assert.equal(GLOSSARY[label]?.group, 'elemental', label);
  for (const label of ['Hex', 'Poison', 'Bleed'])
    assert.equal(GLOSSARY[label]?.group, 'affliction', label);
});
