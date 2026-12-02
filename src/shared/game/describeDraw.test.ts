import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeCard, GLOSSARY } from './describe.ts';

void test('Draw has a canonical glossary entry and keeps its printed numbers', () => {
  const draw = GLOSSARY.Draw;
  assert.ok(draw);
  assert.equal(draw.category, 'keyword');
  assert.equal(draw.description, 'Draw this many cards from your draw pile.');
  assert.ok(describeCard('steadyHand').includes('Draw 3'));
  assert.ok(describeCard('windwardCut').some(line => line.includes('Draw 1')));
});
