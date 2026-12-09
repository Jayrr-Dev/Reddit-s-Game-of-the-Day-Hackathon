import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNodeGains, createCharacter, setTraitNode, traitNodeArms, withCurrentTraitBoard } from '../../../shared/game/character.ts';
import { traitRowProgress, traitStatProgress } from './traitStatProgress.ts';

void test('Vigor shield potential respects actual board rewards and owned nodes', () => {
  const fresh = { ...withCurrentTraitBoard(createCharacter()), level: 40 };
  const initial = traitStatProgress(fresh, 'vigor');
  assert.equal(initial.has('meleeFlat'), false);
  const base = initial.get('shieldPercent')!;
  assert.equal(base.earned, 0);
  assert.ok(base.max > 0);

  const branch = Object.values(traitNodeArms('vigor', fresh.legacyTraitLayout))
    .find(arm => arm.some(id => (buildNodeGains(fresh, 'vigor', id).shieldPercent ?? 0) > 0))!;
  let character = setTraitNode(fresh, 'vigor', 1, true);
  for (const id of branch) character = setTraitNode(character, 'vigor', id, true);
  const completed = traitStatProgress(character, 'vigor').get('shieldPercent')!;
  assert.deepEqual(completed, { earned: base.max, max: base.max });
  assert.deepEqual(traitStatProgress(fresh, 'vigor').get('shieldPercent'), base);
});

void test('Endurance tracks the flat Guard potential separately from Vigor’s percent bonus', () => {
  const character = withCurrentTraitBoard(createCharacter());
  const progress = traitStatProgress(character, 'endurance');
  assert.equal(progress.has('shieldPercent'), false);
  assert.equal(progress.get('shieldFlat')?.earned, 0);
  assert.ok(progress.get('shieldFlat')!.max > 0);
});

void test('Blunt and Sharp show separate flat and percentage limits on the current board', () => {
  const character = withCurrentTraitBoard(createCharacter());
  const progress = traitStatProgress(character, 'strength');
  const blunt = traitRowProgress(progress, ['meleeFlat', 'meleePercent', 'bluntFlat', 'bluntPercent']);
  const sharp = traitRowProgress(progress, ['meleeFlat', 'meleePercent', 'sharpFlat', 'sharpPercent']);
  assert.deepEqual(blunt.map(entry => entry.unit), ['', '%']);
  assert.deepEqual(sharp.map(entry => entry.unit), ['', '%']);
  assert.ok([...blunt, ...sharp].every(entry => entry.earned === 0 && entry.max > 0));
  assert.equal(blunt[0]!.max + sharp[0]!.max, 70);
  assert.equal(blunt[1]!.max + sharp[1]!.max, 230);
});