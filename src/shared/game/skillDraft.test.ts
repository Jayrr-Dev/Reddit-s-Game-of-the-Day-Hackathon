// --- SKILL DRAFT ---
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter } from './character.ts';
import { isCirclePending, replaySkillDraft, undoPendingCircle, type SkillDraftAction } from './skillDraft.ts';

const entry = { branch: 1, tier: 0, slot: 0 };
const next = { branch: 1, tier: 1, slot: 0 };
const buy = (pick: typeof entry): SkillDraftAction => ({ type: 'buySkill', pick });

void test('replay keeps only actions that change the character', () => {
  const saved = { ...createCharacter(), level: 3 };
  const draft = replaySkillDraft(saved, [buy(next), buy(entry), buy(entry)]);
  assert.deepEqual(draft.actions, [buy(entry)], 'unreachable and over-budget buys are dropped');
  assert.deepEqual(draft.character.skillPicks, [entry]);
  assert.equal(saved.skillPicks?.length ?? 0, 0, 'the saved character is untouched');
});

void test('undoing a pending circle also drops circles that needed it', () => {
  const saved = { ...createCharacter(), level: 20 };
  assert.equal(isCirclePending(saved, entry), true);
  const draft = replaySkillDraft(saved, [buy(entry), buy(next)]);
  assert.equal(draft.actions.length, 2);
  const undone = undoPendingCircle(saved, draft.actions, entry);
  assert.deepEqual(undone.actions, []);
  assert.equal(isCirclePending(draft.character, entry), false, 'a saved circle is not pending');
});
