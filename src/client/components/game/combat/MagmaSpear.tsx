// MAGMA SPEAR
// Wraith's Flamelance throws a jagged obsidian spear split by glowing magma cracks. A fire
// tail streams behind it, a molten streak lingers on its path, every target it pierces
// splashes magma, and the screen flashes on the first hit (the engine's damage frame).
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { playSound } from '../../../lib/gameAudio';
import { MAGMA_SPEAR_FLIGHT_MS, type SpearPlan, type SpearPoint } from '../../../lib/magmaSpear';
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
/** Share of the whole flight at `ms`, the offset WAAPI keyframes take. */
const offsetOf = (plan: SpearPlan, ms: number) => Math.min(1, ms / Math.max(1, plan.durationMs));

/** Keyframes that walk the spear through its planned poses, each with its own easing (wind-up, throw, hit-stop, coast). */
function flightKeyframes(plan: SpearPlan): Keyframe[] {
  return plan.poses.map((pose, index) => ({
    translate: `${pose.x}px ${pose.y}px`, rotate: pose.angleDeg + 'deg', offset: offsetOf(plan, pose.atMs),
    easing: pose.easing, opacity: index === plan.poses.length - 1 ? 0 : 1,
  }));
}

/**
 * Keyframes that draw the molten streak in step with the tip: it starts once the wind-up ends,
 * reaches each target on that target's hit beat, then runs out to the exit point.
 */
function streakKeyframes(plan: SpearPlan): Keyframe[] {
  const legs = plan.path.slice(1).map((point, index) => Math.hypot(point.x - plan.path[index]!.x, point.y - plan.path[index]!.y));
  const total = Math.max(1, legs.reduce((sum, leg) => sum + leg, 0));
  let drawn = 0;
  const reached = legs.map(leg => (drawn += leg) / total);
  const launch = plan.poses[1]!;
  const beats = [...plan.hits.map(hit => hit.atMs), plan.durationMs];
  return [
    { strokeDashoffset: 1, offset: 0 },
    { strokeDashoffset: 1, offset: offsetOf(plan, launch.atMs), easing: launch.easing },
    ...beats.map((ms, index) => ({ strokeDashoffset: 1 - (reached[index] ?? 1), offset: offsetOf(plan, ms) })),
  ];
}

/** The cooling magma line left along the whole path, drawn at the spear's pace. */
function MagmaStreak({ plan }: { plan: SpearPlan }) {
  const line = useRef<SVGPolylineElement>(null);
  useLayoutEffect(() => {
    const animation = line.current?.animate(streakKeyframes(plan), { duration: plan.durationMs, fill: 'both' });
    return () => animation?.cancel();
  }, [plan]);
  const points = plan.path.map(point => point.x + ',' + point.y).join(' ');
  return (
    <svg className="magma-spear-streak" aria-hidden="true">
      <polyline ref={line} points={points} pathLength={1} />
    </svg>
  );
}

// --- SPEAR ---
export function MagmaSpear({ plan, reduced, onDone }: { plan: SpearPlan; reduced: boolean; onDone: () => void }) {
  const body = useRef<HTMLDivElement>(null);
  // FLIGHT: each pose carries its own easing, so the tip still meets every target on its planned beat.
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
    '--first-hit-ms': (plan.hits[0]?.atMs ?? MAGMA_SPEAR_FLIGHT_MS) + 'ms',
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
