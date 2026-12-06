import type { CombatState } from '../../shared/game/types.ts';

const depth = { front: 0, back: 1, horizon: 2 } as const;

export const DRAGONFIRE_CARD = 'rainOfCoals';
export const DRAGONFIRE_FLIGHT_MS = 630;

/** Use actual Burn arrivals, not the clicked units alone: Piercing can reach others. */
export function dragonfireLanes(before: CombatState, after: CombatState): number[][] {
  const columns = new Map<number, typeof before.heroes>();
  for (const unit of before.heroes) {
    const next = after.heroes.find(hero => hero.uid === unit.uid) ?? after.fallen?.find(hero => hero.uid === unit.uid);
    if (!next || (next.statuses.burn <= unit.statuses.burn && next.burnDamageTaken === unit.burnDamageTaken)) continue;
    const column = unit.col ?? 1;
    columns.set(column, [...columns.get(column) ?? [], unit]);
  }
  return [...columns].sort(([a], [b]) => a - b)
    .map(([, units]) => units.sort((a, b) => depth[a.row] - depth[b.row]).map(unit => unit.uid));
}

export const dragonfireLaneDelay = (lane: number) => lane * 60;
export const dragonfireContact = (lane: number, index: number, count: number) =>
  90 + dragonfireLaneDelay(lane) + index * (count > 2 ? 102 : 162);
