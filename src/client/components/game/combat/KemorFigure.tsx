import { useEffect, useState, useSyncExternalStore } from 'react';
import { KEMOR_MOVES } from '../../../../shared/game/kemor';
import idle from '../../../assets/heroes/kemor/idle.webp';
import body from '../../../assets/heroes/kemor/body.webp';
import left from '../../../assets/heroes/kemor/wing-left.webp';
import right from '../../../assets/heroes/kemor/wing-right.webp';
import punch from '../../../assets/heroes/kemor/punch.webp';
import kick from '../../../assets/heroes/kemor/kick.webp';
import landing from '../../../assets/heroes/kemor/landing.webp';
import palm from '../../../assets/heroes/kemor/palm.webp';
import './kemor.css';

const TRACKS = new Map<string, { image: string; beats: readonly number[] }>([
  [KEMOR_MOVES.punch, { image: punch, beats: [0, 60, 118, 180, 315, 425] }],
  [KEMOR_MOVES.kick, { image: kick, beats: [0, 75, 150, 220, 350, 455] }],
  [KEMOR_MOVES.land, { image: landing, beats: [0, 65, 125, 195, 320, 440] }],
  [KEMOR_MOVES.palm, { image: palm, beats: [0, 65, 130, 215, 355, 450] }],
]);

const media = () => typeof window === 'undefined' ? undefined : window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribe = (notify: () => void) => {
  const query = media();
  query?.addEventListener('change', notify);
  return () => query?.removeEventListener('change', notify);
};
const read = () => media()?.matches ?? false;

/** Frame-by-frame attacks are separate from the continuously flapping wing rig. */
export function KemorFigure({ aloft, move }: { aloft: boolean; move?: string | undefined }) {
  const reduced = useSyncExternalStore(subscribe, read, () => false);
  const track = move ? TRACKS.get(move) : undefined;
  const [pose, setPose] = useState<{ move: string; i: number }>();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    if (reduced || !track || !move) return;
    const queue = track.beats.map((ms, i) => window.setTimeout(() => setPose({ move, i }), ms));
    return () => queue.forEach(id => window.clearTimeout(id));
  }, [move, reduced, track]);

  const showPose = !reduced && !!track && failed !== track.image;
  const i = pose?.move === move ? pose?.i ?? 0 : 0;
  const flying = !reduced && !showPose && (aloft || move === KEMOR_MOVES.soar);

  return <div data-kemor-figure className="kemor-figure" aria-hidden="true">
    {showPose
      ? <svg className="kemor-figure__part" data-kemor-pose={i} viewBox={i * 512 + ' 0 512 548'}>
          <image href={track.image} width="3072" height="576" onError={() => setFailed(track.image)} />
        </svg>
      : flying
        ? <svg className="kemor-figure__part" data-kemor-wingbeat viewBox="0 0 1024 1495">
            <image className="kemor-figure__wing kemor-figure__wing--left" href={left} width="1024" height="1536" />
            <image className="kemor-figure__wing kemor-figure__wing--right" href={right} width="1024" height="1536" />
            <image href={body} width="1024" height="1536" />
          </svg>
        : <svg className="kemor-figure__part" viewBox="0 0 1024 1495">
            <image href={idle} width="1024" height="1536" />
          </svg>}
  </div>;
}
