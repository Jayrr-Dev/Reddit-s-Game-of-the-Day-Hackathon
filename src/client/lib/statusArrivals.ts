import type { Statuses, StatusId } from '../../shared/game/types.ts';

/** Announce a fresh effect, not a new stack or a duration refresh. */
export const gainedStatusIds = (before: Statuses, after: Statuses): StatusId[] =>
  (Object.keys(after) as StatusId[]).filter(id => after[id] > 0 && !(before[id] > 0));