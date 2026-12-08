import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTUS_EXECUTION, ARTUS_EXECUTION_WINDUP } from './artusSupport.ts';
import { describeHeroMoveList, hasSignatureIntent } from './describe.ts';
import { STAG_WINDUP, WINTERFALL_BOSS_ID } from './winterfallStag.ts';

void test('Artus execution and its windup are signature visuals without a combat timing flag', () => {
  const moves = describeHeroMoveList('holyKing');
  for (const execution of [ARTUS_EXECUTION_WINDUP, ARTUS_EXECUTION]) {
    const intent = moves.find(move => move.name === execution.name);
    assert.ok(intent);
    assert.ok(hasSignatureIntent(intent));
    assert.equal(intent.isSignature, false);
    assert.equal(execution.isSignature, undefined);
  }
  const rally = moves.find(move => move.name === 'Rally');
  assert.ok(rally);
  assert.equal(hasSignatureIntent(rally), false);
});

void test('signature appearance covers native signature moves and their explicit telegraph stage', () => {
  const moves = describeHeroMoveList(WINTERFALL_BOSS_ID);
  assert.ok(moves.some(move => move.isSignature && hasSignatureIntent(move)));
  const windup = moves.find(move => move.name === STAG_WINDUP);
  assert.ok(windup);
  assert.ok(hasSignatureIntent(windup));
});

void test('Brace is a dedicated intent and retains its tooltip and amount', () => {
  const rally = describeHeroMoveList('holyKing').find(move => move.name === 'Rally');
  assert.deepEqual(rally?.intents.find(intent => intent.kind === 'brace'), { kind: 'brace', text: '1', label: 'Brace 1' });
  assert.equal(rally?.intents.some(intent => intent.kind === 'buff' && intent.label.startsWith('Brace')), false);
});
