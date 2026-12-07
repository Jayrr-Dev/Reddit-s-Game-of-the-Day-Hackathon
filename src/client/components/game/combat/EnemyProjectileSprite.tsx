import type { CSSProperties } from 'react';
import type { EnemyProjectileLook } from '../../../lib/enemyProjectileArt';

const art = import.meta.glob('../../../assets/enemy-projectiles/*.svg', {
  eager: true, query: '?inline', import: 'default',
}) as Record<string, string>;

const WIDTH: Partial<Record<EnemyProjectileLook, number>> = {
  harpoon: 91, javelin: 86, siegeBolt: 82, fireSiegeBolt: 86,
  iceBoulder: 94, thornpod: 80, powderKeg: 88, dragonFlame: 140,
  hymnRing: 114, starBeam: 145, solarLance: 148, judgmentSpear: 121,
};
export function EnemyProjectileSprite({ look }: { look: EnemyProjectileLook }) {
  return <span className="enemy-projectile-art" data-enemy-projectile={look}
    style={{ '--enemy-projectile-width': (WIDTH[look] ?? 68) + 'px' } as CSSProperties} aria-hidden="true">
    <img alt="" draggable={false} src={art['../../../assets/enemy-projectiles/' + look + '.svg']} />
  </span>;
}
