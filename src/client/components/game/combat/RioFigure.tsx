import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import rioIdle from '../../../assets/heroes/rio-grounded.webp';
import rioAirborneIdle from '../../../assets/heroes/rio-airborne-idle.webp';
import rioAirborneStill from '../../../assets/heroes/rio-airborne-still.webp';
import attackAtlas from '../../../assets/heroes/rio-action-attack.webp';
import talonsAtlas from '../../../assets/heroes/rio-action-talons.webp';
import { RIO_THUNDER_TALONS_ROWS } from '../../../content/rioThunderTalons';
import chargeAtlas from '../../../assets/heroes/rio-action-charge.webp';
import takeoffAtlas from '../../../assets/heroes/rio-action-dive.webp';
import expandedTakeoff from '../../../assets/heroes/rio-action-takeoff-v2.webp';
import smiteAtlas from '../../../assets/heroes/rio-action-smite.webp';
import type { HeroAction } from '../../../content/heroLooks';
import { RIO_POSES, rioPoseOf, type RioPose } from '../../../content/rioMotion';
import { prefersReducedMotion } from '../../../lib/motion';
import { tyrellFramePosition as atlasFramePosition } from '../../../content/tyrellMotion';
import { rioFeatherFilter } from '../../../content/rioPalette';
import './rio-entrance.css';
import { RioDiveMotion } from './RioDiveMotion';
import { rioAttackDepth, rioCelSoleOffset } from '../../../content/rioAttackDepth';
import { RioTakeoffMotion } from './RioTakeoffMotion';
import { preloadRioThundercry, RioThundercryMotion } from './RioThundercryMotion';
import { preloadRioScreech, RioScreechMotion } from './RioScreechMotion';
import { RIO_INTRO_CROUCH_MS, RIO_INTRO_SCREECH, RIO_PROUD_CRY } from '../../../content/rioIntroCue';

const atlases = { attack: attackAtlas, talons: talonsAtlas, charge: chargeAtlas, takeoff: takeoffAtlas, smite: smiteAtlas };
const imgClass = 'pointer-events-none size-full select-none object-contain object-bottom';

function RioFlightFigure({ takeoffKey, expanded }: { takeoffKey?: string | number | undefined; expanded: boolean }) {
  const [finished, setFinished] = useState<string | number>();
  const complete = useCallback(() => setFinished(takeoffKey), [takeoffKey]);
  if (takeoffKey !== undefined && takeoffKey !== finished && !prefersReducedMotion()) {
    return <RioTakeoffMotion key={takeoffKey} source={expanded && expandedTakeoff ? expandedTakeoff : takeoffAtlas}
      expanded={expanded && !!expandedTakeoff} onComplete={complete} />;
  }
  return <picture className="pointer-events-none block size-full" data-rio-airborne-idle="" aria-hidden="true">
    <source media="(prefers-reduced-motion: reduce)" srcSet={rioAirborneStill} />
    <img className={imgClass} alt="" draggable={false} src={rioAirborneIdle} style={{ filter: rioFeatherFilter }} />
  </picture>;
}

function RioPosePlayback({ pose, aloft, moveName }: { pose: RioPose; aloft: boolean; moveName?: string | undefined }) {
  const layer = useRef<HTMLDivElement>(null);
  const depth = useRef<HTMLDivElement>(null);
  const standing = useRef<HTMLImageElement>(null);
  const attack = pose === 'attack' || pose === 'talons' || pose === 'smite' ? pose : undefined;
  const planted = !aloft && !!attack;
  const artSize = pose === 'smite' && planted ? 1.42 : 1;
  const holds = RIO_POSES[pose];
  const rows = pose === 'talons' ? RIO_THUNDER_TALONS_ROWS : 2;
  useLayoutEffect(() => {
    if (!layer.current?.animate || prefersReducedMotion()) return;
    const total = holds.reduce<number>((sum, hold) => sum + hold, 0);
    let elapsed = 0;
    const frames: Keyframe[] = holds.map((hold, index) => {
      const offset = elapsed / total;
      elapsed += hold;
      return {
        offset, backgroundPosition: atlasFramePosition(index, rows), easing: 'steps(1,end)',
        ...(planted && attack && { translate: '0 ' + rioCelSoleOffset(attack, index, artSize) + '%' }),
      };
    });
    const motion = { duration: total, fill: 'both' as const };
    if (!planted || !attack) frames.push({ offset: 1, backgroundPosition: atlasFramePosition(holds.length - 1, rows) });
    else {
      frames[0] = { ...frames[0], visibility: 'hidden' };
      frames[1] = { ...frames[1], visibility: 'visible' };
      frames.push(
        { offset: (total - 30) / total, visibility: 'hidden' },
        { offset: 1, visibility: 'hidden' },
      );
    }
    const playback = layer.current.animate(frames, motion);
    const extras: Animation[] = [];
    if (attack && depth.current) {
      extras.push(depth.current.animate(rioAttackDepth(attack, moveName, total).map(({ ms, scale, pitch, yaw }) => ({
        offset: ms / total,
        transform: `perspective(900px) rotateX(${-pitch}deg) rotateY(${yaw}deg) scale(${scale})`,
        easing: 'cubic-bezier(.24,.60,.37,1)',
      })), motion));
    }
    if (planted && standing.current) extras.push(standing.current.animate([
      { offset: 0, visibility: 'visible', easing: 'steps(1,end)' },
      { offset: holds[0]! / total, visibility: 'hidden', easing: 'steps(1,end)' },
      { offset: (total - 30) / total, visibility: 'visible' },
      { offset: 1, visibility: 'visible' },
    ], motion));
    return () => { playback.cancel(); extras.forEach(animation => animation.cancel()); };
  }, [artSize, attack, holds, moveName, planted, rows]);

  return <div className="flex size-full items-end justify-center" style={{ containerType: 'size' }} aria-hidden="true">
    <div className="pointer-events-none relative shrink-0 select-none" style={{ width: 'min(100cqw, 100cqh)', aspectRatio: '1' }}>
      <div ref={depth} data-rio-pose-depth={attack} className="relative size-full" style={{ transformOrigin: '50% 97.8515625%' }}>
      {planted && <img ref={standing} data-rio-pose-bookend="" className={imgClass + ' absolute inset-0'} src={rioIdle} alt="" draggable={false} />}
      <div ref={layer} data-rio-pose={pose} className="pointer-events-none absolute inset-0 select-none"
        style={{ backgroundImage: 'url("' + atlases[pose] + '")', backgroundSize: `300% ${rows * 100}%`,
          backgroundRepeat: 'no-repeat', backgroundPosition: atlasFramePosition(holds.length - 1, rows),
          visibility: planted ? 'hidden' : undefined, scale: artSize,
          transformOrigin: '50% 97.8515625%', filter: pose === 'talons' ? undefined : rioFeatherFilter }} />
      </div>
    </div>
  </div>;
}

export function RioFigure({ action, aloft, hovering, introducing }: {
  action?: HeroAction | null | undefined; aloft?: boolean | undefined; hovering?: boolean | undefined; introducing?: boolean | undefined;
}) {
  const [ready, setReady] = useState<ReadonlySet<RioPose>>(() => new Set());
  const [expandedReady, setExpandedReady] = useState(false);
  useEffect(() => {
    let live = true;
    preloadRioScreech();
    preloadRioThundercry();
    for (const pose of Object.keys(atlases) as RioPose[]) {
      const img = new Image();
      img.onload = () => {
        if (live) setReady(previous => previous.has(pose) ? previous : new Set([...previous, pose]));
      };
      img.src = atlases[pose];
    }
    if (expandedTakeoff) {
      const img = new Image();
      img.onload = () => { if (live) setExpandedReady(true); };
      img.src = expandedTakeoff;
    }
    return () => { live = false; };
  }, []);
  if (action?.rioThundercry) return <RioThundercryMotion key={action.playbackBeat} phase={action.rioThundercry} />;
  const pose = rioPoseOf(action);
  if (pose === 'charge' && ready.has('charge')) {
    return <RioDiveMotion key={action?.playbackBeat ?? 'dive'} />;
  }
  if (pose === 'takeoff' && (ready.has('takeoff') || expandedReady)) return <RioFlightFigure takeoffKey={action?.playbackBeat ?? 'takeoff'} expanded={expandedReady} />;
  if (pose && ready.has(pose)) {
    return <RioPosePlayback key={action?.playbackBeat ?? pose} pose={pose} aloft={!!aloft} moveName={action?.moveName} />;
  }
  if (action?.moveName === RIO_PROUD_CRY) {
    const airborne = Boolean(aloft || hovering);
    return <div className="rio-proud-cry relative size-full" aria-hidden="true">
      <div className="rio-proud-cry__idle size-full">
        {airborne ? <RioFlightFigure expanded={expandedReady} /> : <img className={imgClass} src={rioIdle} draggable={false} alt="" />}
      </div>
      <RioScreechMotion key={action.playbackBeat} airborne={airborne} proud />
    </div>;
  }
  if (!introducing && (aloft || hovering) && action?.moveName !== RIO_INTRO_SCREECH) return <RioFlightFigure expanded={expandedReady} />;
  return <div className="rio-ground-figure relative size-full" aria-hidden="true" style={introducing ? { ['--rio-crouch-ms' as string]: RIO_INTRO_CROUCH_MS + 'ms' } : undefined}>
    <img data-rio-ground-idle="" className={imgClass} src={rioIdle} draggable={false} alt="" />
    {action?.moveName === RIO_INTRO_SCREECH && <RioScreechMotion />}
    {introducing && <div className="rio-entrance-cels" aria-hidden="true">
      <div className="rio-entrance-art" style={{ filter: rioFeatherFilter }}>
        <img className={imgClass + ' rio-entrance-cel rio-entrance-cel--open'} src={rioAirborneIdle} alt="" draggable={false} />
        <div className="rio-entrance-cel rio-entrance-cel--land" style={{ backgroundImage: 'url("' + expandedTakeoff + '")' }} />
      </div>
    </div>}
  </div>;
}
