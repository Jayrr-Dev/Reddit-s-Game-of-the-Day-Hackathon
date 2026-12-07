// ===================================================================
// SKILL DRAFT
// Skill tree picks stay pending on the client until the player
// presses Save. The draft is a list of the same run actions the
// server replays, so saving just sends them in order and the server
// rules (point budget, path requirements) stay the one check.
// ===================================================================
import type { CharacterState } from './character.ts';
import { applyCharacterAction, type RunAction } from './run.ts';
import { skillRank, type SkillPick } from './skills.ts';

// --- TYPES ---
export type SkillDraftAction = Extract<RunAction, { type: 'buySkill' | 'skillPath' }>;
export type SkillDraft = { character: CharacterState; actions: SkillDraftAction[] };

// --- HELPERS ---
const isSameCircle = (a: SkillPick, b: SkillPick) => a.branch === b.branch && a.tier === b.tier && a.slot === b.slot;

// --- REPLAY ---
/** Apply pending actions to the saved character, dropping any that no longer change it
 *  (e.g. a buy whose parent was undone), so the kept list always replays cleanly. */
export function replaySkillDraft(saved: CharacterState, actions: readonly SkillDraftAction[]): SkillDraft {
  let character = saved;
  const kept: SkillDraftAction[] = [];
  for (const action of actions) {
    const next = applyCharacterAction(character, action);
    if (next === character) continue;
    character = next;
    kept.push(action);
  }
  return { character, actions: kept };
}

// --- UNDO ---
/** True when every rank on this circle is still pending, so it can be undone for free. */
export const isCirclePending = (saved: CharacterState, pick: SkillPick): boolean =>
  skillRank((saved.skillPicks ?? []).filter((p) => p.branch === pick.branch), pick.tier, pick.slot) === 0;

/** Undo a pending circle: drop its buys, then replay so circles that needed it fall away too. */
export const undoPendingCircle = (saved: CharacterState, actions: readonly SkillDraftAction[], pick: SkillPick): SkillDraft =>
  replaySkillDraft(saved, actions.filter((a) => !(a.type === 'buySkill' && isSameCircle(a.pick, pick))));
