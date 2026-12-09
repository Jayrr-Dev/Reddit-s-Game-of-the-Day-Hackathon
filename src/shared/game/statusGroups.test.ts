// --- STATUS GROUPS: which Mechanics library heading each status sits under ---
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, STATUS_GROUP_LABEL, statusTooltipCategory } from './describe.ts';

void test('elemental statuses get their own Elemental group, out of Afflictions', () => {
  assert.equal(STATUS_GROUP_LABEL.elemental, 'Elemental');
  for (const label of ['Burn', 'Frost', 'Shock'])
    assert.equal(GLOSSARY[label]?.group, 'elemental', label);
  for (const label of ['Hex', 'Poison', 'Bleed'])
    assert.equal(GLOSSARY[label]?.group, 'affliction', label);
});

void test('tooltip footers identify all stacking buffs without calling Enfeeble a buff', () => {
  for (const title of ['Protection I', 'Protection VI', 'Instinct 3', 'Empower III'])
    assert.equal(statusTooltipCategory(title), 'Stacking Buff', title);
  assert.equal(statusTooltipCategory('Enfeeble II'), 'Curse');
});

void test('tooltip footers distinguish elementals, ordinary status effects and standalone curses', () => {
  for (const title of ['Frost','Burn 4','Shock 8 on hit'])
    assert.equal(statusTooltipCategory(title), 'Elemental', title);
  for (const title of ['Bleed 2', 'Poison'])
    assert.equal(statusTooltipCategory(title), 'Status Effect', title);
  for (const title of ['Hex ALL 4', 'Vex 2', 'Enfeeble II', 'Disrupt 2'])
    assert.equal(statusTooltipCategory(title), 'Curse', title);
  assert.equal(statusTooltipCategory('Guard 5'), undefined);
  assert.equal(statusTooltipCategory('Deal Damage'), undefined);
});
