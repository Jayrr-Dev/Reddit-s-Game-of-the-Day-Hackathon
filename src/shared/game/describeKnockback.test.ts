import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeBurnRule, describeMightRule, describePiercingRule, describeReinforceRule, describeDispelRule, describeStrainedRule, describeFatigueRule, describePinRule, describeGuardRule, describeHealRule, describeHitRule, describeKnockbackRule, describeBackstepRule, describePullRule, describeDistanceRule, describeChargeRule, GLOSSARY, isCurseKeyword } from './describe.ts';

void test('Knockback tooltips print the card distance and only the two core rules', () => {
  assert.equal(describeKnockbackRule('Knockback 2')?.description,
    'Knocks the target **2 lines** back\nAdds **25% of the damage dealt** for each line moved');
  assert.equal(describeKnockbackRule('Knockback 1')?.description,
    'Knocks the target **1 line** back\nAdds **25% of the damage dealt** for each line moved');
  assert.equal(describeKnockbackRule('Damage 12'), undefined);
});

void test('Charge tooltips print the card distance, bare Charge moves 1', () => {
  const momentumLine = 'Gain stacking **Momentum** (+50% **Melee** Damage up to 2x)';
  assert.equal(GLOSSARY['Charge']?.description, 'Move forward 1 if clear\n' + momentumLine);
  assert.equal(describeChargeRule('Charge 2')?.description,
    'Move forward 2 if clear\nGain stacking **Momentum** 2 (+75% **Melee** Damage up to 2x)\nMomentum depends on distance reached');
  assert.equal(describeChargeRule('Charge'), undefined);
});

void test('Pull tooltips print the card distance and the blocked rule', () => {
  assert.equal(describePullRule('Pull 1')?.description, 'Move target forward **1 line**\nBlocked if the line is full');
  assert.equal(describePullRule('Pull 2')?.description, 'Move target forward **2 lines**\nBlocked if the line is full');
  assert.equal(describePullRule('Damage 4'), undefined);
});

void test('Distance tooltips print the card distance with a bold move', () => {
  assert.equal(describeDistanceRule('Distance 1')?.description, 'Increased **move** distance by **1**');
  assert.equal(describeDistanceRule('Distance 2')?.description, 'Increased **move** distance by **2**');
  assert.equal(GLOSSARY['Distance']?.description, 'Increased **move** distance by **N**');
  assert.equal(describeDistanceRule('Damage 4'), undefined);
});

void test('Hit tooltips print the card hit count in one plain line', () => {
  assert.equal(describeHitRule('Hit 3')?.description, 'Damage **3 times** in one attack');
  assert.equal(describeHitRule('Hit +1'), undefined);
});

void test('Guard tooltips print the card amount', () => {
  assert.equal(describeGuardRule('Guard 2')?.description, 'Block **2** damage until the next turn');
  assert.equal(describeGuardRule('Damage 2'), undefined);
});

void test('Burn tooltips print the card amount in three plain lines', () => {
  assert.equal(describeBurnRule('Burn 3')?.description,
    'Deal **3** initial Burn damage\nAdd **3** Burn stacks\nDeal damage equal to the Burn stacks at the start of the turn\nOn trigger, halve the stacks');
});

void test('Pin tooltips print the card turns', () => {
  assert.equal(describePinRule('Pin 1')?.description, "Can't cast movement for **1 turn**\nAdditional **Pin** stacks turns");
});

void test('Might tooltips print the card amount', () => {
  assert.equal(describeMightRule('Might 2')?.description, 'Deal **2** extra Melee damage (Blunt, Sharp)');
});

void test('Piercing tooltips print the card count and say afflictions apply on hit', () => {
  assert.equal(describePiercingRule('Piercing 2')?.description,
    'Hits up to **2** enemies behind the target\nIgnores **Armor**, **Protection** and **Guard**\nApplies on-hit afflictions to every enemy hit');
});

void test('Reinforce tooltips print the card amount', () => {
  assert.equal(describeReinforceRule('Reinforce 2')?.description, 'Add **+2** to all **Guard** cards');
});

void test('Dispel tooltips print the card count', () => {
  assert.equal(describeDispelRule('Dispel 1')?.description, 'Remove **1** random buff from the target\nExcludes **Guard** and Boss Passives');
});

void test('Strained tooltips print the card amount', () => {
  assert.equal(describeStrainedRule('Strained 2')?.description, 'Lose **2** **Energy** next turn');
});

void test('Fatigue tooltips print the card amount', () => {
  assert.equal(describeFatigueRule('Fatigue 3')?.description, 'Draw **3** fewer cards next turn');
});

void test('Strained is a self-drawback, not a Curse', () => {
  assert.equal(isCurseKeyword('Strained'), false);
  assert.equal(isCurseKeyword('Strained 2'), false);
  assert.equal(isCurseKeyword('Hex 2'), true);
});

void test('Backstep tooltips say only how far you move back', () => {
  assert.equal(describeBackstepRule('Backstep 2')?.description, 'Move back **2**');
  assert.equal(describeBackstepRule('Backstep')?.description, 'Move back **1**');
  assert.equal(describeBackstepRule('Damage 6'), undefined);
});

void test('Heal tooltips use the card amount, flat or percent', () => {
  assert.equal(describeHealRule('Heal 12')?.description, 'Heal **12** HP, up to the target’s maximum.');
  assert.equal(describeHealRule('Heal 25% HP')?.description, 'Heal **25%** HP, up to the target’s maximum.');
  assert.equal(describeHealRule('Healing Potion'), undefined);
});
