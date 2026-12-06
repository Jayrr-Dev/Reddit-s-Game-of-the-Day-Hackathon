import type { CombatState, MagicElement } from '../../shared/game/types';

type Snapshot = Pick<CombatState, 'forcedMovement'> & {
  player: Pick<CombatState['player'], 'frostShatterDamageTaken'>;
};

/** A new shove can break Frost even when the player cannot move. */
export function playerKnockbackCue(before: Snapshot, after: Snapshot, element?: MagicElement) {
  const push = after.forcedMovement;
  if (push?.move !== 'backStep' || push.count <= (before.forcedMovement?.count ?? 0)) return;
  const shattered = (after.player.frostShatterDamageTaken ?? 0) > (before.player.frostShatterDamageTaken ?? 0);
  if (push.distance <= 0 && !shattered) return;
  return { distance: push.distance, ice: shattered || element === 'ice' };
}

export function showPlayerIceCrack(layer: SVGSVGElement, distance: number, reduced: boolean) {
  const shards = layer.querySelectorAll('polygon');
  layer.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  layer.animate(
    [{ opacity: .9 }, { opacity: .73, offset: .3 }, { opacity: 0 }],
    { duration: reduced ? 290 : distance > 1 ? 670 : 530, easing: 'ease-out' },
  );
  if (reduced) return;
  const vectors = [[-63, 43], [32, -70], [90, 20], [37, 68], [-40, -60], [-87, -8]];
  shards.forEach((shard, i) => {
    const [x, y] = vectors[i]!;
    shard.animate([{ transform: 'none', opacity: .9 }, { transform: 'translate(' + x + 'px,' + y + 'px)', opacity: 0 }],
      { duration: 350, easing: 'cubic-bezier(.1,.65,.3,1)' });
  });
}
