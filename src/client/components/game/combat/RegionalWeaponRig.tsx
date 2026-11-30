import type { CSSProperties } from 'react';
import type { HeroId } from '../../../../shared/game/heroes';
import type { HeroAction } from '../../../content/heroLooks';

const parts = import.meta.glob('../../../assets/heroes/regions-rigs/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const placements: Partial<Record<HeroId, { name: string; pivot: string; mode: 'thrust' | 'staff' }>> = {
  frostbornSpearman: { name: 'frostborn-spearman', pivot: '15% 49%', mode: 'thrust' },
  hedgeWizard: { name: 'hedge-wizard', pivot: '14% 46%', mode: 'staff' },
  rimeWitch: { name: 'rime-witch', pivot: '21% 41%', mode: 'staff' },
};

export function RegionalWeaponRig({ id, src, action }: { id: HeroId; src: string; action: HeroAction | null | undefined }) {
  const placement = placements[id];
  const drawRig = placement && (action?.style === 'magic' || action?.style === 'melee' || (action?.style === 'support' && placement.mode === 'staff'));
  if (!placement || !drawRig) return null;
  const part = (layer: string) => parts['../../../assets/heroes/regions-rigs/' + placement.name + '-' + layer + '.webp'];
  if (!part('body') || !part('weapon') || !part('grip')) return null;
  return (
    <div aria-hidden="true" className="regional-painted-rig" data-regional-rig={placement.mode}
      style={{ '--rig-pivot': placement.pivot } as CSSProperties}>
      <img alt="" draggable={false} className="regional-rig-rest" src={src} />
      <img alt="" draggable={false} className="regional-rig-body" src={part('body')} />
      <img alt="" draggable={false} className="regional-rig-weapon" src={part('weapon')} />
      <img alt="" draggable={false} className="regional-rig-grip" src={part('grip')} />
    </div>
  );
}
