import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeCard, describeDrawRule, GLOSSARY } from './describe.ts';

void test('Draw has a canonical glossary entry and keeps its printed numbers', () => {
  const draw = GLOSSARY.Draw;
  assert.ok(draw);
  assert.equal(draw.category, 'keyword');
  assert.equal(draw.description, 'Draw cards.');
  assert.ok(describeCard('steadyHand').includes('Draw 3'));
  assert.ok(describeCard('windwardCut').some(line => line.includes('Draw 1')));
});

void test('Draw tooltips use the card amount and match singular and plural', () => {
  for (const [id, expected] of [['whisperblade', 'Add 1 card to your hand'], ['steadyHand', 'Add 3 cards to your hand']] as const) {
    assert.equal(describeCard(id).map(describeDrawRule).find(Boolean)?.description, expected);
  }
  assert.equal(describeDrawRule('Draw order'), undefined);
});
