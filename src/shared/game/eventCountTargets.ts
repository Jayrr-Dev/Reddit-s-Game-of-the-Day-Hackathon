import type { DevEvent } from './eventLibrary.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';

export const EVENT_COUNT_TARGETS = [
  ['Legendary', 2], ['Epic', 3], ['Rare', 5], ['Uncommon', 8], ['Common', 12],
] as const;
export const EVENT_COUNT_TOTAL = EVENT_COUNT_TARGETS.reduce((sum, [, target]) => sum + target, 0);
export const GLOBAL_EVENT_COUNT_TARGETS = [
  ['Legendary', 3], ['Epic', 5], ['Rare', 8], ['Uncommon', 12], ['Common', 16],
] as const;
export const GLOBAL_EVENT_COUNT_TOTAL = GLOBAL_EVENT_COUNT_TARGETS.reduce((sum, [, target]) => sum + target, 0);
const EVENT_SCOPES = ['Global', ...CAMPAIGN_REGION_NAMES] as const;
type Scope = typeof EVENT_SCOPES[number];

const belongsTo = (event: DevEvent, scope: Scope): boolean =>
  scope === 'Global' ? event.type === 'Global' : event.type === 'Region' &&
    (event.curio?.region ? [event.curio.region, event.curio.alternateRegion] : [event.location]).includes(scope);

export function eventCountRows(live: readonly DevEvent[], drafts: readonly DevEvent[]) {
  return EVENT_SCOPES.map(scope => {
    const inScope = (events: readonly DevEvent[]) => new Map(events.filter(event => belongsTo(event, scope)).map(event => [event.id, event]));
    const liveEvents = inScope(live);
    const draftEvents = inScope(drafts);
    for (const id of liveEvents.keys()) draftEvents.delete(id);
    const tiers = (scope === 'Global' ? GLOBAL_EVENT_COUNT_TARGETS : EVENT_COUNT_TARGETS).map(([rarity, target]) => ({
      rarity, target,
      live: [...liveEvents.values()].filter(event => event.rarity === rarity).length,
      draft: [...draftEvents.values()].filter(event => event.rarity === rarity).length,
    }));
    return { scope, tiers, live: liveEvents.size, draft: draftEvents.size };
  });
}
