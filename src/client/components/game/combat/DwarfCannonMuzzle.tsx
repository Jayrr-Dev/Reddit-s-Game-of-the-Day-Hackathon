import type { CSSProperties } from 'react';
import { DWARF_CANNON_FIRE, DWARF_CANNON_GRAPESHOT } from '../../../../shared/game/regionUnits';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_SHOT_RELEASE_MS } from '../../../hooks/useHeroTurn';
import './dwarf-cannon-muzzle.css';

export function DwarfCannonMuzzle({ action }: { action: HeroAction | null | undefined }) {
  const firing = action?.style === 'range' && !action.isCharging &&
    (action.moveName === DWARF_CANNON_FIRE || action.moveName === DWARF_CANNON_GRAPESHOT);
  const pellets = action?.moveName === DWARF_CANNON_GRAPESHOT;
  return <div className="dwarf-cannon-fx-layer" aria-hidden="true">
    <span className="dwarf-cannon-muzzle" data-dwarf-cannon-muzzle=""
      style={{ '--dwarf-cannon-release': HERO_SHOT_RELEASE_MS + 'ms' } as CSSProperties}>
      {firing && <svg key={action.moveName} viewBox="0 0 120 120" className="dwarf-cannon-blast"
        data-dwarf-cannon-blast={action.moveName}>
        <g className="dwarf-cannon-smoke" fill="#b4a28b">
          <path d="M27 71C4 63 8 40 29 35c-2-17 20-24 32-13 9-12 28-8 34 4 21 1 29 25 15 38 9 18-11 36-28 31-8 16-31 16-40 1-17 4-31-12-15-25Z" />
          <path fill="#e8cfaa" d="M28 58C28 39 45 37 56 40c12-13 29-8 34 6 13 5 12 23-1 28-1 14-22 22-31 9-13 7-30-3-25-15-8-3-7-7-5-10Z" />
        </g>
        <g className="dwarf-cannon-flame">
          <path fill="#ee8036" d="m60 42 9-28 5 34 25-15-13 23 30 6-28 6 12 18-23-12-2 29-16-27-15 21 5-25-26 10 13-20L8 53l31-3-6-22 19 15Z"/>
          <path fill="#ffbc63" d="m61 47 7-16 3 21 16-8-7 15 19 3-18 5 6 12-16-9-4 23-9-20-12 12 4-18-19 4 12-12-17-5 20-2-5-13 12 9Z"/>
          <path fill="#fff1c8" d="m60 50 8 4 12-3-7 9 11 4-14 2-4 13-5-12-12 5 3-9-13-5 14-2 3-7Z"/>
          {pellets ? <path d="m88 50 20-9m-13 23 18 2M36 75l-15 13M36 45 22 34" stroke="#ffc982" strokeWidth="3" strokeLinecap="round"/>
            : <path d="m83 39 11-14m2 49 16 8M28 72l-14 9M39 36l-8-14" stroke="#ffd38c" strokeWidth="3" strokeLinecap="round"/>}
        </g>
      </svg>}
    </span>
  </div>;
}
