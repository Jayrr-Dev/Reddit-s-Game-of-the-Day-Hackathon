import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { HeroAction } from '../../../content/heroLooks';
import { YULAEL_CHARGE, YULAEL_VERDICT } from '../../../../shared/game/angelknightYulael';
import { yulaelAttackMs } from '../../../content/yulaelAttackMotion';

const assets = import.meta.glob('../../../assets/heroes/yulael-attacks/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

type Pose = { url: string; columns: number; rows: number };
const slugOf = (move: string) => move.toLowerCase().replaceAll(' ', '-');
const urlOf = (slug: string) => assets[`../../../assets/heroes/yulael-attacks/${slug}.webp`];
const cellAt = (index: number, columns: number, rows: number) =>
  `${100 * (index % columns) / Math.max(1, columns - 1)}% ${100 * Math.floor(index / columns) / Math.max(1, rows - 1)}%`;

function AttackCel({ move, pose }: { move: string; pose: Pose }) {
  const cel = useRef<HTMLDivElement>(null);
  const count = pose.columns * pose.rows;
  const impact = Math.max(0, count - 2);
  useLayoutEffect(() => {
    if (!cel.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Walk only registered, independently drawn cels; don't morph or move the idle.
    const keyframes = Array.from({ length: count }, (_, index) => ({
      offset: index * .8 / Math.max(1, count - 1),
      backgroundPosition: cellAt(index, pose.columns, pose.rows),
      easing: 'steps(1, end)',
    }));
    keyframes.push({ offset: 1, backgroundPosition: cellAt(count - 1, pose.columns, pose.rows), easing: 'linear' });
    const player = cel.current.animate(keyframes, { duration: yulaelAttackMs(move), fill: 'both' });
    return () => player.cancel();
  }, [count, pose, move]);
  return <div ref={cel} aria-hidden="true" data-yulael-attack={move}
    className="pointer-events-none absolute bottom-0 left-1/2 h-full -translate-x-1/2 aspect-square select-none"
    style={{
      backgroundImage: `url("${pose.url}")`, backgroundRepeat: 'no-repeat',
      backgroundSize: `${100 * pose.columns}% ${100 * pose.rows}%`,
      backgroundPosition: cellAt(impact, pose.columns, pose.rows),
    }} />;
}

export function YulaelAttackPlayback({ action, children }: { action?: HeroAction | null | undefined; children: ReactNode }) {
  const [clips, setClips] = useState<Readonly<Record<string, Pose>>>({});
  useEffect(() => {
    let mounted = true;
    for (const [path, url] of Object.entries(assets)) {
      const slug = path.split('/').at(-1)?.replace(/\.webp$/, '');
      if (!slug) continue;
      const img = new Image();
      img.src = url;
      void img.decode().then(() => {
        // This atlas library uses uniformly registered 384px square cels.
        const columns = img.naturalWidth / 384;
        const rows = img.naturalHeight / 384;
        if (mounted && Number.isInteger(columns) && Number.isInteger(rows) && columns * rows > 1)
          setClips(current => ({ ...current, [slug]: { url, columns, rows } }));
      }).catch(() => {});
    }
    return () => { mounted = false; };
  }, []);
  const move = action?.moveName;
  const slug = move && slugOf(move === YULAEL_CHARGE && action?.style === 'melee' ? YULAEL_VERDICT : move);
  const clip = slug && urlOf(slug) ? clips[slug] : undefined;
  return move && clip && !action?.isCharging ? <AttackCel key={move} move={move} pose={clip} /> : children;
}
