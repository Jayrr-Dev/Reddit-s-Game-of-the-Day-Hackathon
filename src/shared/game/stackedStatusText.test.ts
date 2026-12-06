import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeCard, describeStackedCardRule, describeStackedStatus } from './describe.ts';

void test('Protection copy shows only the displayed tier and its duration', () => {
  assert.deepEqual(describeStackedStatus('protection'), {
    label: 'Protection I',
    description: 'Reduce damage taken by 25%\nLasts 2 turns\nStack Protection to upgrade',
  });
  assert.equal(describeStackedCardRule('Protection III', 3)?.description,
    'Reduce damage taken by 75%\nLasts 3 turns\nStack Protection to upgrade');
  assert.equal(describeStackedStatus('protection', 4, 1, true).description,
    'Reduce damage taken by 95%\n1 turn left\nCannot stack or refresh\nApplies Malaise 1 when it expires');
});

void test('Stone Sleep lists Protection duration directly below its tier', () => {
  const lines = describeCard('sinSlothEpic');
  assert.deepEqual(lines.slice(1), ['Protection I', 'Lasts 2 turns']);
});

void test('other stacking statuses get rank-specific copy without changing their max-tier rules', () => {
  assert.deepEqual(describeStackedCardRule('Enfeeble II to all'), {
    label: 'Enfeeble II',
    description: 'Reduce attack damage dealt by 50%\nLasts 2 turns\nStack Enfeeble to upgrade\nTriggers existing Hex when applied',
  });
  assert.match(describeStackedStatus('instinct', 4).description, /95% dodge \(except Hex\).*Recast to refresh.*Malaise 1/s);
  assert.doesNotMatch(describeStackedStatus('protection', 6).description, /Malaise/);
});
