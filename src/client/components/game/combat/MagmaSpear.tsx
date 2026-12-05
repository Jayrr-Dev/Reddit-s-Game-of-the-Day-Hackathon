// MAGMA SPEAR
// Wraith's Flamelance throws a jagged obsidian spear split by glowing magma cracks. A fire
// tail streams behind it, a molten streak lingers on its path, every target it pierces
// splashes magma, and the screen flashes on the first hit (the engine's damage frame).
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { playSound } from '../../../lib/gameAudio';
import { MAGMA_SPEAR_FLIGHT_MS, type SpearPlan, type SpearPoint, type SpearWaypoint } from '../../../lib/magmaSpear';
import './magma-spear.css';

// --- TIMING ---
/** The streak and impacts linger after the spear is gone, then the parent clears it. */
const LINGER_MS = 700;

/** Total time on screen, so the parent can clear it. */
const magmaSpearDurationMs = (plan: SpearPlan) => plan.durationMs + LINGER_MS;

// --- SPEAR ART ---
/** Obsidian shards (tip at x=0, pointing right) with molten seams and a white-hot point. */
function SpearArt() {
  return (
    <svg className="magma-spear-art" viewBox="-230 -26 236 52" aria-hidden="true">
      {/* SHAFT: overlapping black glass facets, jagged on both edges. */}
      <polygon className="magma-spear-glass" points="4,0 -34,-11 -46,-5 -70,-14 -88,-6 -120,-12 -150,-5 -190,-8 -226,-2 -226,2 -190,8 -150,5 -120,12 -88,6 -70,14 -46,5 -34,11" />
      <polygon className="magma-spear-facet" points="4,0 -34,-11 -46,-5 -88,-6 -150,-5 -226,-2 -226,0" />
      {/* BARBS: sharp splinters flaring back from the head. */}
      <polygon className="magma-spear-glass" points="-30,-9 -62,-24 -52,-8" />
      <polygon className="magma-spear-glass" points="-30,9 -62,24 -52,8" />
      <polygon className="magma-spear-glass" points="-96,-6 -118,-19 -112,-5" />
      <polygon className="magma-spear-glass" points="-96,6 -118,19 -112,5" />
      {/* MAGMA: cracks of molten light running down the glass. */}
      <polyline className="magma-spear-crack" points="-2,0 -20,-3 -34,2 -52,-2 -74,3 -96,-1 -128,2 -160,-1 -224,0" />
      <polyline className="magma-spear-crack magma-spear-crack-thin" points="-40,-6 -56,-16 -50,-9" />
      <polyline className="magma-spear-crack magma-spear-crack-thin" points="-40,6 -56,16 -50,9" />
      <polyline className="magma-spear-crack magma-spear-crack-thin" points="-82,-3 -104,-9 -116,-4" />
      <polyline className="magma-spear-crack magma-spear-crack-thin" points="-82,3 -104,9 -116,4" />
      <circle className="magma-spear-point" cx="-6" cy="0" r="5" />
    </svg>
  );
}

// --- IMPACT ---
/** A magma splash with obsidian shards where the spear passes through a target. */
function MagmaImpact({ point, atMs }: { point: SpearPoint; atMs: number }) {
  const style = { left: point.x, top: point.y, '--hit-ms': atMs + 'ms' } as CSSProperties;
  return (
    <div className="magma-impact" style={style} aria-hidden="true">
      <span className="magma-impact-splash" />
      {[-150, -110, -70, -30, 20, 60].map(angle => (
        <span key={angle} className="magma-impact-shard" style={{ '--shard-angle': angle + 'deg' } as CSSProperties} />
      ))}
    </div>
  );
}

// --- FLIGHT ---
/** Keyframes that move the spear corner to corner, snapping its heading at each target it pierces. */
function flightKeyframes(plan: SpearPlan): Keyframe[] {
  const at = (ms: number) => Math.min(1, ms / Math.max(1, plan.durationMs));
  const pose = (point: SpearWaypoint, angle: number) => ({ translate: `${point.x}px ${point.y}px`, rotate: angle + 'deg' });
  return plan.waypoints.flatMap((point, index) => {
    const before = plan.waypoints[index - 1];
    const isLast = index === plan.waypoints.length - 1;
    const arrive = { ...pose(point, before?.angleDeg ?? point.angleDeg), offset: at(point.atMs), opacity: isLast ? 0 : 1 };
    // TURN: a hair after passing a target, it points along the next straight leg.
    return before && !isLast ? [arrive, { ...pose(point, point.angleDeg), offset: Math.min(1, at(point.atMs) + .001), opacity: 1 }] : [arrive];
  });
}

/** The cooling magma line left along the whole path, drawn at the spear's pace. */
function MagmaStreak({ plan }: { plan: SpearPlan }) {
  const points = plan.waypoints.map(point => point.x + ',' + point.y).join(' ');
  return (
    <svg className="magma-spear-streak" aria-hidden="true">
      <polyline points={points} pathLength={1} />
    </svg>
  );
}

// --- SPEAR ---
export function MagmaSpear({ plan, reduced, onDone }: { plan: SpearPlan; reduced: boolean; onDone: () => void }) {
  const body = useRef<HTMLDivElement>(null);
  // FLIGHT: one linear move so the tip passes each target exactly on its planned beat.
  useLayoutEffect(() => {
    const animation = body.current?.animate(flightKeyframes(plan), { duration: plan.durationMs, easing: 'linear', fill: 'forwards' });
    return () => animation?.cancel();
  }, [plan]);
  // SOUND + CLEANUP: a spear crash on each pierce, then let the parent unmount us.
  useEffect(() => {
    const crashes = plan.hits.map((hit, index) => window.setTimeout(() => playSound('mikhaelSpearImpact', index ? .5 : .8, 1.15), hit.atMs));
    const finish = window.setTimeout(onDone, magmaSpearDurationMs(plan));
    return () => { crashes.forEach(window.clearTimeout); window.clearTimeout(finish); };
  }, [plan, onDone]);
  const style = {
    '--travel-ms': plan.durationMs + 'ms', '--first-hit-ms': (plan.hits[0]?.atMs ?? MAGMA_SPEAR_FLIGHT_MS) + 'ms',
  } as CSSProperties;
  return (
    <>
      <div className="magma-spear" style={style} data-reduced={reduced || undefined} aria-hidden="true">
        <MagmaStreak plan={plan} />
        <div ref={body} className="magma-spear-body">
          <span className="magma-spear-tail" />
          <span className="magma-spear-tail magma-spear-tail-core" />
          <SpearArt />
        </div>
      </div>
      {plan.hits.map(hit => <MagmaImpact key={hit.atMs} {...hit} />)}
      {!reduced && <div className="magma-flash" style={style} aria-hidden="true" />}
    </>
  );
}
