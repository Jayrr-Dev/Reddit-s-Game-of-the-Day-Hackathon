import type { CSSProperties } from 'react';
import { HERO_ANCHOR_ATTR, HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { dragonfireLaneDelay } from '../../../lib/dragonfire';

type Flame = { x: number; y: number; length: number; angle: number; width: number; delay: number; id: number };

export function dragonfireFlames(view: HTMLElement, lanes: readonly (readonly number[])[]): Flame[] {
  return lanes.flatMap((uids, id) => {
    const points = uids.flatMap(uid => {
      const body = view.querySelector(`[${HERO_UID_ATTR}="${uid}"] [${HERO_ANCHOR_ATTR}]`);
      const r = body?.getBoundingClientRect();
      return r?.width ? [{ x: r.x + r.width / 2, y: r.y + r.height * .74, width: r.width }] : [];
    });
    const near = points[0];
    if (!near) return [];
    const far = points.at(-1)!;
    const width = Math.max(35, Math.min(105, near.width * .78));
    const direction: Point = points.length === 1 ? { x: 0, y: -1 } : { x: far.x - near.x, y: far.y - near.y };
    const dist = Math.hypot(direction.x, direction.y);
    const unit = dist > 1 ? { x: direction.x / dist, y: direction.y / dist } : { x: 0, y: -1 };
    const pad = width * .72;
    return [{ x: near.x - unit.x * pad, y: near.y - unit.y * pad,
      length: Math.max(dist + pad * 2, width * 2), angle: Math.atan2(unit.x, -unit.y) * 180 / Math.PI,
      width, delay: dragonfireLaneDelay(id), id }];
  });
}

/** Each flame sheet projects from the first affected enemy toward the last in that column. */
export function DragonfireLayer({ flames }: { flames: readonly Flame[] }) {
  return <div className="dragonfire-layer" data-dragonfire aria-hidden="true">
    {flames.map(lane => <div className="dragonfire-lane" key={lane.id}
      style={{ left: lane.x, top: lane.y, width: lane.width, height: lane.length,
        '--dragonfire-angle': lane.angle + 'deg', '--dragonfire-delay': lane.delay + 'ms' } as CSSProperties}>
      <i className="dragonfire-sheet" />
      {Array.from({ length: 13 }, (_, i) => <b className="dragonfire-ember" key={i}
        style={{ '--x': (11 + (i * 31) % 79) + '%', '--y': (3 + (i * 13) % 96) + '%',
          '--drift': ((i % 2 ? 1 : -1) * (7 + (i % 5) * 5)) + 'px', '--delay': 25 + i * 21 + 'ms',
          '--size': (2 + (i % 4)) + 'px' } as CSSProperties} />)}
    </div>)}
  </div>;
}
