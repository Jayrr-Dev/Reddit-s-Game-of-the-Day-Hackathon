import type { AreaTerrain } from '../../../shared/game/areaMap';

const slopes = 'M0 0h232C142 38 178 92 92 119Q38 134 0 166ZM800 254q-72-8-115 43t-139 123h254Z';
const hills = 'M0 0h282Q177 50 139 119T0 186ZM800 259q-102 6-147 83t-122 78h269Z';
const stone = 'M0 0h195L144 42l-4 43-65 44-18 66L0 228ZM800 198l-57 42-17 63-65 30-52 87h191Z';
const ridges = 'M0 0h244l-36 28-29-9-40 48-34-14-42 45L0 125ZM800 285l-30 24-31-12-47 51-22-15-73 87h203Z';
const shore = 'M0 0h251Q164 60 95 71T0 112ZM800 289q-103 4-149 73t-133 58h282Z';
const dunes = 'M0 0h304Q176 36 113 89T0 131ZM800 289q-82 9-136 46t-148 85h284Z';

/** Broad, low-contrast terrain at the edges. Playable landmarks are separate. */
export function RegionalLocalArt({ map, terrain }: { map: string; terrain: AreaTerrain }) {
  const ice = /frozen lake/i.test(map);
  const sand = /dune|oasis/i.test(map);
  const floor = terrain === 'city' || terrain === 'citadel';
  const shape = ice ? shore : sand ? dunes : terrain === 'tunnels' ? stone : terrain === 'peak' ? ridges
    : terrain === 'woods' ? hills : slopes;
  if (floor || terrain === 'bridge' || terrain === 'village') return null;
  return <g pointerEvents="none" data-area-ground={ice ? 'ice' : sand ? 'sand' : terrain}>
    <path d={shape} fill="var(--atlas-verge, var(--trail-verge, #685642))" opacity={terrain === 'tunnels' ? '.22' : '.18'}/>
    {ice && <path d="M18 145q78-37 142-45m468 253q81-42 161-36" fill="none" stroke="#f0fcff" opacity=".26" strokeWidth="2"/>}
    {sand && <path d="M12 160q73-14 136-56m503 246q64-27 139-32" fill="none" stroke="#fff0c7" opacity=".24" strokeWidth="2"/>}
  </g>;
}
