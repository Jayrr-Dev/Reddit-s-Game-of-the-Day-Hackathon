import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { HitPop, PlayerHitPop } from '../../../hooks/useHitPops';
import { effectTierOf } from '../../../lib/effectScale';
import { playSound } from '../../../lib/gameAudio';
import { seeded, spread } from '../../../lib/seeded';
import './sky-lightning.css';

type Point = { x: number; y: number };
type Strike = { key: string; seed: number; stacks: number; at: Point; application?: boolean };

const SKY_START_Y = -48;
const BOLT_WEIGHTS = [1, 1.43, 1.9, 2.5] as const;
const PROFILES = [
  [-.42, -.29, -.44, .12, -.17, .31, .2, .35, -.12],
  [.7, .48, .51, .08, -.24, -.09, -.31, -.2, .13],
  [-.75, -.52, -.3, -.46, .05, .24, .11, .29, -.13],
  [.28, .17, -.11, .1, .34, .17, -.44, -.2, -.24],
  [-.15, .32, .15, .55, .31, -.13, -.03, -.29, -.14],
] as const;

/** Make a main channel, snapped side forks and the burst at the landing point. */
const boltOf = ({ seed, stacks, at }: Strike) => {
  const tier = effectTierOf(stacks);
  const profile = PROFILES[seed % PROFILES.length]!;
  const width = Math.min(104, 34 + at.y * .15) * (1 + tier * .10);
  const height = at.y - SKY_START_Y;
  const hand = seeded(seed, 1) < .5 ? 1 : -1;
  const trunk = profile.map((offset, i) => ({
    x: at.x + hand * (offset + spread(seed, i + 3) * .12) * width,
    y: SKY_START_Y + height * i / profile.length,
  })).concat(at);
  const path = (points: Point[]) => points.map(({ x, y }, i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  // Heavy strikes are an uneven ribbon, not just a scaled-up thin trace.
  const ribbon = tier < 2 ? undefined : path([
    ...trunk.map((p, i) => ({ x: p.x - (i === trunk.length - 1 ? 0 : (2 + seeded(seed, i + 318) * 4) * tier), y: p.y })),
    ...trunk.map((p, i) => ({ x: p.x + (i === trunk.length - 1 ? 0 : (2 + seeded(seed, i + 351) * 4) * tier), y: p.y })).reverse(),
  ]) + 'Z';
  const forks = Array.from({ length: 2 + tier * 2 }, (_, i) => {
    const a = trunk[2 + ((i * 2 + seed) % 7)]!;
    const dx = (i % 2 ? 1 : -1) * width * (.42 + seeded(seed, i + 27) * .43);
    const dy = Math.min(a.y < at.y ? (at.y - a.y) * .74 : 0, height * (.1 + seeded(seed, i + 41) * .16));
    return path([a, { x: a.x + dx * .22, y: a.y + dy * .33 }, { x: a.x + dx * .6, y: a.y + dy * .37 },
      { x: a.x + dx * .54, y: a.y + dy * .68 }, { x: a.x + dx, y: a.y + dy }]);
  });
  if (seed % 3 !== 2) {
    const merge = trunk[4]!;
    const dx = hand * width * .66;
    forks.push(path([
      { x: trunk[0]!.x + dx, y: SKY_START_Y },
      { x: trunk[1]!.x + dx * .64, y: trunk[1]!.y },
      { x: trunk[2]!.x + dx * .78, y: trunk[2]!.y },
      { x: merge.x + dx * .42, y: trunk[3]!.y },
      merge,
    ]));
  }
  const sparkCount = 8 + tier * 2;
  const sparks = Array.from({ length: sparkCount }, (_, i) => {
    const angle = -Math.PI + (i + .24 + seeded(seed, i + 52) * .52) / sparkCount * Math.PI;
    const size = (14 + seeded(seed, i + 85) * 22) * (1 + tier * .27);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    return path([
      { x: at.x + dx * 5, y: at.y + dy * 4 },
      { x: at.x + dx * size * .46 - dy * 1.5, y: at.y + dy * size * .3 + dx * 1.5 },
      { x: at.x + dx * size, y: at.y + dy * size * .7 },
    ]) + 'Z';
  }).join(' ');
  return { tier, trunk: path(trunk), forks: forks.join(' '), sparks, ribbon };
};

/** Sample actual combat anchors at the moment of each burst. */
export const SkyLightningLayer = ({ enemies, player, showShockGains }: { enemies: readonly HitPop[]; player: readonly PlayerHitPop[]; showShockGains?: boolean }) => {
  const layer = useRef<HTMLDivElement>(null);
  const lastClap = useRef<number | undefined>(undefined);
  // A fresh visual seed per battle. Strike ids add variety without shifting mid-flash.
  const [battleSeed] = useState(() => Math.floor(Math.random() * 100_000));
  const [strikes, setStrikes] = useState<Strike[]>([]);
  useLayoutEffect(() => {
    const latestGain = showShockGains ? enemies.findLast(pop => pop.kind === 'shock') : undefined;
    const activeEnemies = enemies.filter(pop => pop.kind === 'shockBurst' || pop === latestGain);
    const activePlayer = player.filter(pop => pop.kind === 'shockBurst');
    const arena = layer.current;
    if (!arena || (!activeEnemies.length && !activePlayer.length)) {
      setStrikes(previous => previous.length ? [] : previous);
      return;
    }
    if (latestGain && latestGain.id !== lastClap.current && !arena.closest('[inert]')) {
      lastClap.current = latestGain.id;
      playSound('stormThunderClap', 1, .84);
    }
    const field = arena.getBoundingClientRect();
    const hp = activePlayer.length ? arena.parentElement?.querySelector('.table-player-health')?.getBoundingClientRect() : undefined;
    const next: Strike[] = activeEnemies.map(({ id, point, shockStacks, amount, kind }) => ({
      ...(kind === 'shock' && { application: true }),
      key: 'enemy-' + id, seed: battleSeed + id * 2, stacks: shockStacks ?? amount,
      at: { x: point.x - field.left, y: point.y - field.top },
    }));
    if (hp) for (const { id, shockSpan, shockStacks, amount } of activePlayer) {
      const ratio = shockSpan ? (shockSpan.start + shockSpan.end) / 200 : .5;
      next.push({
        key: 'player-' + id, seed: battleSeed + id * 2 + 1, stacks: shockStacks ?? amount,
        at: { x: hp.left - field.left + Math.max(8, Math.min(hp.width - 8, hp.width * ratio)), y: hp.top - field.top + hp.height / 2 },
      });
    }
    // Keep a launched bolt pinned to its original point until it fades.
    setStrikes(previous => next.map(strike => previous.find(old => old.key === strike.key) ?? strike));
  }, [battleSeed, enemies, player, showShockGains]);

  return <div ref={layer} className="sky-lightning-layer" aria-hidden="true">
    {strikes.length > 0 && <svg className="sky-lightning-canvas">
      {strikes.map(strike => {
        const { tier, trunk, forks, sparks, ribbon } = boltOf(strike);
        return <g key={strike.key} data-sky-lightning={strike.key} data-shock-tier={tier} data-lightning-application={strike.application || undefined}
          className="sky-lightning-strike"
          style={{ '--bolt-weight': BOLT_WEIGHTS[tier] } as CSSProperties}>
          <path className="sky-bolt-halo" d={trunk} />
          <path className="sky-bolt-forks" d={forks} />
          {ribbon && <path className="sky-bolt-ribbon" d={ribbon} />}
          <path className="sky-bolt-edge" d={trunk} />
          <path className="sky-bolt-white" d={trunk} />
          <ellipse className="sky-bolt-contact" cx={strike.at.x} cy={strike.at.y} rx={9 + tier * 5} ry={3 + tier * 1.5} />
          {tier >= 2 && <ellipse className="sky-bolt-shockwave" cx={strike.at.x} cy={strike.at.y}
            rx={21 + tier * 9} ry={5 + tier * 2} />}
          <path className="sky-bolt-sparks" d={sparks} />
        </g>;
      })}
    </svg>}
  </div>;
};
