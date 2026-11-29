import type { DustWisp } from '../../../hooks/useEnemyDustTrail';
import './combat-fx.css';

/** White dust stays on the ground path while the unit slides away. */
export const EnemyDustTrail = ({ wisps }: { wisps: readonly DustWisp[] }) => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20">
    {wisps.map(({ id, x, y, length, height, angle }) => (
      <span key={id} className="enemy-slide-dust"
        style={{ left: x, top: y, width: length, height, rotate: angle + 'deg' }}>
        <span />
      </span>
    ))}
  </div>
);
