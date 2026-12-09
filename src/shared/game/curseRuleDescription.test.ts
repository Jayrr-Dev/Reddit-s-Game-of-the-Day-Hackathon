import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { COUNTED_RULE_DESCRIBERS, describeCard, describeCardEffect, GLOSSARY, isCurseKeyword } from './describe.ts';

void test('Doom prints Curse 33 using the counted curse keyword', () => {
  assert.ok(describeCard('doom').includes('Curse 33'));
  assert.equal(describeCardEffect({ kind: 'randomCurses', target: 'one', amount: 2 }, getCard('doom')), 'Curse 2');
  assert.ok(isCurseKeyword('Curse 33'));
  assert.equal(isCurseKeyword('Curse'), false);
});

void test('the Curse tooltip uses the roll count and explains repeat rolls', () => {
  assert.ok(GLOSSARY.Curse);
  const tooltip = COUNTED_RULE_DESCRIBERS.Curse!;
  assert.deepEqual(tooltip('Curse 33'), { label: 'Curse 33', description: 'Apply **33** random curses to one enemy. Rolls can repeat.' });
  assert.match(tooltip('Curse 1')!.description, /random curse to one enemy/);
  assert.equal(tooltip('Curse'), undefined);
});
