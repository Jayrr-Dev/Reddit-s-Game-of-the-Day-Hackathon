import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { heroWeaponOf } from '../../../../shared/game/heroes';
import type { HeroAction } from '../../../content/heroLooks';
import { RegionalAttack } from './RegionalAttack';
import { holtPoseTrack } from './holtPoseTiming';
import idle from '../../../assets/heroes/regions/holt-faceted.webp';
import atlas from '../../../assets/heroes/regions-poses/holt-faceted-actions.webp';

const CELL_WIDTH = 704;
const CELL_HEIGHT = 624;
const BASELINE = 610;
const IDLE_HEIGHT_IN_ATLAS = 574;
const CELL_COLUMNS = 3;
const CELL_ROWS = 2;

const media = () => typeof window === 'undefined' ? undefined : window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeMotion = (notify: () => void) => {
  const query = media();
  query?.addEventListener('change', notify);
  return () => query?.removeEventListener('change', notify);
};
const prefersLessMotion = () => media()?.matches ?? false;

/** Only registered, separately drawn cels move. The original approved idle is never transformed as an attack. */
export function HoltBattleFigure({ action, onIdleError }: {
  action: HeroAction | null | undefined;
  onIdleError: () => void;
}) {
  const move = action?.moveName;
  const track = holtPoseTrack(move);
  const reduceMotion = useSyncExternalStore(subscribeMotion, prefersLessMotion, () => false);
  const clip = useId();
  const [atlasFailed, setAtlasFailed] = useState(false);
  const [pose, setPose] = useState<{ move: string; frame: number | null }>();
  useEffect(() => {
    if (!move || !track || reduceMotion || atlasFailed) {
      const reset = window.setTimeout(() => setPose(undefined), 0);
      return () => window.clearTimeout(reset);
    }
    const timers = track.map(([ms, frame]) => window.setTimeout(() => setPose({ move, frame }), ms));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [move, track, reduceMotion, atlasFailed]);

  const frame = reduceMotion || !track || atlasFailed ? null
    : pose && pose.move === move ? pose.frame : track[0][1];
  return (
    <div className="regional-figure" data-regional-sprite="holt" data-regional-weapon={heroWeaponOf("holt")}
      data-holt-move={track ? move : undefined} data-holt-pose={frame ?? undefined} style={{ position: 'relative' }}>
      <img aria-hidden="true" alt="" className="pointer-events-none size-full select-none object-contain object-bottom"
        draggable={false} src={idle} onError={onIdleError} style={{ visibility: frame === null ? undefined : 'hidden' }} />
      {!atlasFailed && !reduceMotion && <svg aria-hidden="true" className="pointer-events-none absolute select-none"
        viewBox={'0 ' + (BASELINE - IDLE_HEIGHT_IN_ATLAS) + ' ' + CELL_WIDTH + ' ' + IDLE_HEIGHT_IN_ATLAS}
        style={{ bottom: 0, left: '50%', height: '100%', width: 'auto', aspectRatio: CELL_WIDTH + ' / ' + IDLE_HEIGHT_IN_ATLAS,
          transform: 'translateX(-50%)', overflow: 'visible', visibility: frame === null ? 'hidden' : undefined }}>
        <defs><clipPath id={clip}><rect width={CELL_WIDTH} height={CELL_HEIGHT} /></clipPath></defs>
        <image href={atlas} clipPath={'url(#' + clip + ')'} x={-((frame ?? 0) % CELL_COLUMNS) * CELL_WIDTH} y={-Math.floor((frame ?? 0) / CELL_COLUMNS) * CELL_HEIGHT}
          width={CELL_WIDTH * CELL_COLUMNS} height={CELL_HEIGHT * CELL_ROWS} onError={() => setAtlasFailed(true)} />
      </svg>}
      {action && <RegionalAttack action={action} weapon={heroWeaponOf("holt")} />}
    </div>
  );
}
