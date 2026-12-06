import type { Statuses, StatusId } from '../../shared/game/types.ts';

/** Announce fresh effects and refreshed wards, even with no change in stacks. */
export const gainedStatusIds = (before: Statuses, after: Statuses, whiteoutPulse = false, protectionCast = false): StatusId[] =>
  (Object.keys(after) as StatusId[]).filter(id => after[id] > 0 &&
    (!(before[id] > 0) || (id === 'frost' && whiteoutPulse) || (id === 'protection' && protectionCast)));