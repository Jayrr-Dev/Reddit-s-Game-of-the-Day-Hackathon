import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { HEAVEN_GATES_COUNT, HEAVEN_GATES_NAME, HEAVEN_GATE_FLIGHT_MS, heavenGateImpactMs, heavenGateLaunchMs } from '../../../../shared/game/heavenGates';
import { nextFloat, shuffle } from '../../../../shared/game/rng';
import { playHeavenGateCue, playSound, prepareHeavenGateAudio } from '../../../lib/gameAudio';
import { heavenGateAim } from '../../../lib/heavenGateAim';
import { MagicCircle } from '../fx/MagicCircle';
import './heaven-gates.css';

const GATE_COLUMNS = 10;
const GATE_ROWS = Math.ceil(HEAVEN_GATES_COUNT / GATE_COLUMNS);
const GATE_SKY_TOP = 9;
const GATE_SKY_DEPTH = 39;
const GATE_REVEAL_STAGGER_MS = 40;
const GATE_AFTERGLOW_MS = 1000;
const GATE_CLOSE_STAGGER_MS = 18;
const GATE_CLOSE_MS = 300;
const GATE_CLOSE_END_MS = GATE_AFTERGLOW_MS + (HEAVEN_GATES_COUNT - 1) * GATE_CLOSE_STAGGER_MS + GATE_CLOSE_MS;

/** Keep the last volley visible without holding up the combat turn. */
export function useGateAfterglow(finishedSeed: number | undefined) {
  const [seed, setSeed] = useState<number>();
  useEffect(() => { if (finishedSeed !== undefined) setSeed(finishedSeed); }, [finishedSeed]);
  useEffect(() => {
    if (seed === undefined) return;
    const timeout = window.setTimeout(() => setSeed(undefined), GATE_CLOSE_END_MS);
    return () => window.clearTimeout(timeout);
  }, [seed]);
  return finishedSeed ?? seed;
}

/** Scatter one gate into each pocket, then reveal the shuffled pockets one at a time. */
function gateLayout(seed: number) {
  let rng = seed;
  const [order, next] = shuffle(rng, Array.from({ length: HEAVEN_GATES_COUNT }, (_, i) => i));
  rng = next;
  return order.map((position, index) => {
    const [x, a] = nextFloat(rng);
    const [y, b] = nextFloat(a);
    const [scale, c] = nextFloat(b);
    rng = c;
    const row = Math.floor(position / GATE_COLUMNS);
    const column = position % GATE_COLUMNS;
    const depth = (row + .5 + (y - .5) * .54) / GATE_ROWS;
    // Each row gets the same mix of sizes, with offsets so sizes don't line up in columns.
    const sizeBand = (column * 7 + row * 3) % GATE_COLUMNS;
    const sizeMix = (sizeBand + scale) / GATE_COLUMNS;
    const size = (16 + sizeMix * 9) * 1.2;
    return {
      x: 3 + (column + .5 + (x - .5) * .52) * 94 / GATE_COLUMNS,
      y: GATE_SKY_TOP + depth * GATE_SKY_DEPTH,
      size,
      maxWidth: 5.6 * 1.2 * (.82 + sizeMix * .36),
      opacity: Math.min(.96, .29 + size * .022),
      spinSeconds: 19 + ((index * 23) % HEAVEN_GATES_COUNT) * 0.44,
      spinDelay: -Math.abs(c % 21),
      revealDelay: index * GATE_REVEAL_STAGGER_MS,
      fireDelay: heavenGateLaunchMs(index),
      closeDelay: GATE_AFTERGLOW_MS + index * GATE_CLOSE_STAGGER_MS,
      seed: c,
    };
  });
}

export const HeavenGatesLayer = memo(function HeavenGatesLayer({ seed, remaining, firing, spent, impactIndex }: {
  seed: number; remaining: number; firing: boolean; spent: boolean; impactIndex: RefObject<number>;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const sounded = useRef<{ seed: number; next: number }>({ seed, next: 0 });
  const gates = useMemo(() => gateLayout(seed), [seed]);
  const [plane, setPlane] = useState<Element | null>(null);
  const [geometry, setGeometry] = useState<{ left: number; top: number; width: number; height: number }>();
  useLayoutEffect(() => {
    const arena = layer.current;
    const table = arena?.closest('.dueling-table');
    const sealPlane = table?.querySelector('[data-heaven-seal-plane]');
    if (!arena || !sealPlane) return;
    setPlane(sealPlane);
    const measure = () => {
      const field = arena.getBoundingClientRect();
      const seals = sealPlane.getBoundingClientRect();
      if (field.width <= 0 || field.height <= 0) return;
      const next = {
        left: ((seals.left - field.left) / field.width) * 1000,
        top: ((seals.top - field.top) / field.height) * 1000,
        width: seals.width / field.width * 10,
        height: seals.height / field.height * 10,
      };
      setGeometry(old => old && old.left === next.left && old.top === next.top &&
        old.width === next.width && old.height === next.height ? old : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(arena);
    observer.observe(sealPlane);
    return () => observer.disconnect();
  }, [firing]);
  useLayoutEffect(() => {
    if (!firing || spent || !plane || !geometry) return;
    const flights = [...(layer.current?.querySelectorAll('.heaven-gates-bolts g') ?? [])]
      .flatMap(group => group.getAnimations());
    const flashes = [...plane.querySelectorAll('.heaven-gate-ring')].flatMap(ring => ring.getAnimations());
    const tracks = [...flights, ...flashes].map(animation => {
      const timing = animation.effect?.getComputedTiming();
      return { animation, from: timing?.delay ?? 0, to: typeof timing?.endTime === 'number' ? timing.endTime : 0 };
    }).sort((a, b) => a.from - b.from);
    for (const track of tracks) track.animation.currentTime = track.from - 1;
    const active: typeof tracks = [];
    let nextTrack = 0;
    if (sounded.current.seed !== seed) sounded.current = { seed, next: 0 };
    const muted = !!layer.current?.closest('[inert]');
    // Advance between impact beats, but hold just short of contact if combat
    // is waiting on a frame. A slow frame can't fire or finish the volley early.
    let beat = impactIndex.current;
    let startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const current = impactIndex.current;
      if (current !== beat) { beat = current; startedAt = now; }
      const elapsed = Math.max(0, now - startedAt);
      const time = beat < 0 ? Math.min(HEAVEN_GATE_FLIGHT_MS - 1, elapsed)
        : Math.min(heavenGateImpactMs(beat + 1) - 1, heavenGateImpactMs(beat) + elapsed);
      while (nextTrack < tracks.length && tracks[nextTrack]!.from <= time) active.push(tracks[nextTrack++]!);
      for (let i = active.length - 1; i >= 0; i--) {
        const { animation, to } = active[i]!;
        animation.currentTime = Math.min(time, to);
        if (time >= to) active.splice(i, 1);
      }
      // Read from the same clock as the seal flash, including reduced-motion mode.
      while (sounded.current.next < gates.length && gates[sounded.current.next]!.fireDelay <= time) {
        const index = sounded.current.next++;
        if (!muted) playHeavenGateCue('launch', index);
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [firing, spent, plane, geometry, impactIndex, seed, gates]);
  const openingCue = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!plane || firing || spent || openingCue.current === seed) return;
    openingCue.current = seed;
    prepareHeavenGateAudio();
    playSound('mikhaelSealReveal', 1, .96);
  }, [plane, seed, firing, spent]);
  return <div ref={layer} className="heaven-gates">
    {!spent && <span className="heaven-gates-count" role="status">
      {HEAVEN_GATES_NAME} <b>{firing ? 'Volley' : `${remaining} ${remaining === 1 ? 'turn' : 'turns'}`}</b>
    </span>}
    {plane && createPortal(<div className="heaven-gates-seals" data-firing={firing || undefined} data-spent={spent || undefined}
      style={{ '--gate-close-time': `${GATE_CLOSE_MS}ms` } as CSSProperties}>
    {gates.map(gate => <div key={gate.seed} className="heaven-gate" style={{
      left: gate.x + '%', top: gate.y + '%', width: 'min(' + gate.size + 'px, ' + gate.maxWidth + '%)',
      '--gate-opacity': gate.opacity,
      '--gate-reveal-delay': `${gate.revealDelay}ms`, '--gate-fire-delay': `${gate.fireDelay}ms`,
      '--gate-close-delay': `${gate.closeDelay}ms`,
      '--gate-spin-time': `${gate.spinSeconds}s`,
      '--gate-spin-delay': `${gate.spinDelay}s`,
    } as CSSProperties}>
      <div className="heaven-gate-ring">
        <MagicCircle complexity="small" seed={gate.seed} color="#ffdc7a" isSpinning={false} className="heaven-gate-spin" />
      </div>
    </div>)}
    </div>, plane)}
    {firing && !spent && geometry && <svg className="heaven-gates-bolts" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      {gates.map((gate, index) => {
        const { left, top, width, height } = geometry;
        const x = left + gate.x * width, y = top + gate.y * height;
        const target = heavenGateAim(seed, index);
        const tx = target.x * 10, ty = target.y * 10;
        const path = `M${x} ${y} Q${(x + tx) / 2 - 28} ${(y + ty) / 2 - 78} ${tx} ${ty}`;
        return <g key={gate.seed} style={{ animationDelay: `${gate.fireDelay}ms`, '--bolt-time': `${HEAVEN_GATE_FLIGHT_MS}ms` } as CSSProperties}>
          <path className="heaven-bolt-bloom" pathLength="1" d={path} />
          <path className="heaven-bolt-core" pathLength="1" d={path} />
        </g>;
      })}
    </svg>}
  </div>;
});
