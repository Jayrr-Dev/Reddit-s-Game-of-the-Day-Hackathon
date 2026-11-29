import type { DustPuff } from '../../../hooks/useEnemyDustTrail';

/** Ground dust stays behind at each sampled point while the unit slides away. */
export const EnemyDustTrail = ({ puffs }: { puffs: readonly DustPuff[] }) => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20">
    {puffs.map(({ id, x, y, width }) => (
      <span key={id} className="enemy-slide-dust" style={{ left: x, top: y, width }} />
    ))}
  </div>
);
