import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Combatant, HeroUnit } from '../../../../shared/game/types';
import { HERO_AFFLICTION_BOX_ATTR, HERO_UID_ATTR, VILLAIN_ANCHOR_ATTR } from '../../../hooks/useCardDrag';
import { cssVars } from '../../../lib/cssVars';
import { playSound } from '../../../lib/gameAudio';
import './frost-shatter.css';

const SHARDS = Array.from({ length: 23 }, (_, i) => {
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  const distance = 38 + (i * 19 % 63);
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance - 14,
    spin: (i % 2 ? 1 : -1) * (105 + i * 19), size: 6 + i % 6 * 2 };
});
type Burst = { id: string; x: number; y: number };
type Props = { stage: RefObject<HTMLDivElement | null>; player: Combatant; heroes: readonly HeroUnit[] };

/** Play one visual cue for each new Frost shatter, not for replayed snapshots. */
export function FrostShatters({ stage, player, heroes }: Props) {
  const seen = useRef(new Map<string, number>());
  const [bursts, setBursts] = useState<readonly Burst[]>([]);
  useEffect(() => {
    const field = stage.current;
    if (!field) return;
    const area = field.getBoundingClientRect();
    const units = [{ unit: player, uid: 'player' }, ...heroes.map(unit => ({ unit, uid: String(unit.uid) }))];
    const fresh: Burst[] = [];
    let sounded = false;
    for (const { unit, uid } of units) {
      const count = unit.frostShatterDamageTaken ?? 0;
      const previous = seen.current.get(uid);
      if (previous === undefined) { seen.current.set(uid, count); continue; }
      if (count <= previous) continue;
      seen.current.set(uid, count);
      sounded = true;
      const anchor = uid === 'player'
        ? field.closest('.dueling-table')?.querySelector('[' + VILLAIN_ANCHOR_ATTR + ']')
        : field.querySelector('[' + HERO_AFFLICTION_BOX_ATTR + '="' + uid + '"]') ??
          field.querySelector('[' + HERO_UID_ATTR + '="' + uid + '"]');
      const box = anchor?.getBoundingClientRect();
      if (!box?.width && uid !== 'player') continue;
      const x = box?.width ? box.left + box.width / 2 - area.left : area.width / 2;
      const y = box?.height ? box.top + box.height * .48 - area.top : area.height * .78;
      fresh.push({ id: uid + ':' + count, x, y: Math.max(18, Math.min(area.height - 24, y)) });
    }
    if (sounded) playSound('frostShatter', 1.08, .9);
    if (fresh.length) queueMicrotask(() => {
      if (stage.current === field) setBursts(current => [...current, ...fresh]);
    });
  }, [heroes, player, stage]);
  return bursts.map(burst => <span className="frost-shatter" data-frost-shatter="" aria-hidden="true"
    key={burst.id} style={{ left: burst.x, top: burst.y }}
    onAnimationEnd={event => {
      if (event.target === event.currentTarget) setBursts(current => current.filter(item => item.id !== burst.id));
    }}>
    <i className="frost-shatter-flash" />
    <i className="frost-shatter-ring" />
    {SHARDS.map(shard => <b key={shard.spin} style={cssVars({
      '--shatter-x': shard.x, '--shatter-y': shard.y, '--shatter-spin': shard.spin, '--shatter-size': shard.size,
    })} />)}
    <span className="frost-shatter-label">Shatter</span>
  </span>);
}
