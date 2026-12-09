import { CAPACITY_QUESTS, capacityQuestProgress, capacityTierInRun } from './capacityQuests.ts';
import { envyQuestCount } from './envyQuest.ts';
import { redTrailCurseCount } from './redTrail.ts';
import type { RunState } from './run.ts';
import { SIN_QUEST_DRAFTS } from './sinQuests.ts';

/** Who handed out a quest: a capacity host, a Sin, or Metatron. */
export type QuestGiverId = 'stash' | 'backpack' | 'carry' | 'envy' | 'wrath' | 'metatron';
export type QuestProgressRow = { id: string; title: string; objective: string; current: number; target: number; giver?: QuestGiverId; turnInHint?: string };

export function activeRunQuestlines(run: RunState): QuestProgressRow[] {
  const rows: QuestProgressRow[] = [];
  for (const { item, title } of CAPACITY_QUESTS) {
    const progress = capacityQuestProgress(run, item);
    if (progress && item.tier > capacityTierInRun(run, item.upgrade)) rows.push({ id: item.id, title, giver: item.upgrade, ...progress,
    ...(item.upgrade === 'stash' && progress.current >= progress.target && { turnInHint: 'Visit any inn.' }) });
  }
  if (run.envyQuest?.acceptedWith && !run.envyQuest.completed) {
    const { title, objective } = SIN_QUEST_DRAFTS.envy[0];
    rows.push({ id: 'envy-quest', giver: 'envy', title, objective, current: envyQuestCount(run), target: 2 });
  }
  if (run.redTrail?.acceptedAt !== undefined && !run.redTrail.key) {
    rows.push({ id: 'red-trail', giver: 'wrath', title: 'Red Trail', objective: 'Obtain two more curses.',
      current: redTrailCurseCount(run) - run.redTrail.acceptedAt, target: 2 });
  }
  return rows;
}
