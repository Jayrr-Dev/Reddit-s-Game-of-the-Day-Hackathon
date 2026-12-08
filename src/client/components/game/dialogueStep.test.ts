import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tapDialogue } from './dialogueStep.ts';

void test('a tap finishes a typing beat before advancing', () => {
  assert.deepEqual(tapDialogue({ index: 0, typed: false }, 3), { index: 0, typed: true });
});
void test('a tap on a typed beat moves to the next beat', () => {
  assert.deepEqual(tapDialogue({ index: 0, typed: true }, 3), { index: 1, typed: false });
});
void test('the last beat stays on screen', () => {
  assert.deepEqual(tapDialogue({ index: 2, typed: true }, 3), { index: 2, typed: true });
});
