import type { CharacterState } from './character.ts';
import { RESPEC_ITEM, spendItem, type ItemBag } from './items.ts';
import type { PlayerBuild } from './playerBuild.ts';
import type { RunAction } from './run.ts';

const isSkillAction = (action: RunAction): action is Extract<RunAction, { type: 'buySkill' | 'skillPath' }> =>
  action.type === 'buySkill' || action.type === 'skillPath';

/** Old histories remain valid. Ordinary saves can only add purchases after that history. */
export function allowsSkillEdits(before: PlayerBuild, after: PlayerBuild): boolean {
  if ((before.skillRevision ?? 0) !== (after.skillRevision ?? 0)) return false;
  const old = before.character.filter(isSkillAction);
  const next = after.character.filter(isSkillAction);
  return next.length >= old.length && old.every((a, index) => {
    const b = next[index];
    return b && a.type === b.type && a.pick.branch === b.pick.branch && a.pick.tier === b.pick.tier && a.pick.slot === b.pick.slot;
  }) && next.slice(old.length).every(a => a.type === 'buySkill');
}

/** Server stamps new purchases at today's price and keeps canonical prices on the saved prefix. */
export function priceNewProfilePurchases(before: PlayerBuild, after: PlayerBuild): PlayerBuild {
  const saved = before.character.filter(isSkillAction);
  let index = 0;
  return { ...after, character: after.character.map(action => {
    if (!isSkillAction(action)) return action;
    const previous = saved[index++];
    if (previous) return previous;
    return action.type === 'buySkill' ? { ...action, currentProfilePrice: true } : action;
  }) };
}

export function respecBuildSkills(build: PlayerBuild, items: ItemBag, character: Pick<CharacterState, 'skillPicks'>) {
  if (!character.skillPicks?.length) return { status: 'empty' } as const;
  const next = spendItem(items, RESPEC_ITEM);
  if (!next) return { status: 'unaffordable' } as const;
  return {
    status: 'respec' as const,
    build: { ...build, skillRevision: (build.skillRevision ?? 0) + 1, character: build.character.filter(a => !isSkillAction(a)) },
    items: next,
  };
}
