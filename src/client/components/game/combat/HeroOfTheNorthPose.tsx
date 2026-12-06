import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import atlas from '../../../assets/heroes/regions-poses/hero-of-the-north-clips.webp';
import type { HeroAction } from '../../../content/heroLooks';
import { HERO_ATTACK_MS } from '../../../hooks/useHeroTurn';
import './hero-of-the-north-pose.css';

type NorthCue = 'attack' | 'buff' | 'laugh' | 'hit';

const NORTH_CLIPS = {
  attack: { windup: '0%', peak: '33.333333%', row: '0%', ms: HERO_ATTACK_MS },
  buff: { windup: '66.666667%', peak: '100%', row: '0%', ms: HERO_ATTACK_MS },
  laugh: { windup: '0%', peak: '33.333333%', row: '100%', ms: 1100 },
  hit: { windup: '66.666667%', peak: '100%', row: '100%', ms: 180 },
} satisfies Record<NorthCue, { windup: string; peak: string; row: string; ms: number }>;

/** Keep captioned entrance laughter and actual combat moves on separate visual cues. */
export function northActionCue(action: HeroAction | null | undefined): NorthCue | undefined {
  if (!action || action.isCharging) return;
  if (action.moveName === 'Frostwatch Laugh') return 'laugh';
  if (action.moveName === 'Saga Shield') return 'buff';
  if (action.moveName === 'Frost Axe' || action.moveName === 'Final Verdict') return 'attack';
}

/** Keep the approved idle visible until the cue's separately painted poses are decoded. */
export function HeroOfTheNorthPose({ action, hitId, children }: {
  action: HeroAction | null | undefined;
  hitId?: number | null | undefined;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    const source = new Image();
    source.src = atlas;
    void source.decode().then(() => { if (mounted) setReady(true); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const cue = ready ? (hitId != null ? 'hit' : northActionCue(action)) : undefined;
  const clip = cue ? NORTH_CLIPS[cue] : undefined;
  const poseKey = cue === 'hit' ? hitId : action?.moveName;
  const style = clip ? {
    '--north-windup': clip.windup, '--north-peak': clip.peak, '--north-row': clip.row, '--north-duration': clip.ms + 'ms',
  } as CSSProperties : undefined;

  return (
    <div className="north-pose-stage" style={style}>
      {cue && clip && (
        <span key={poseKey} className="north-pose-atlas"
          data-north-pose={cue} aria-hidden="true" style={{ backgroundImage: 'url("' + atlas + '")' }} />
      )}
      <div key={`idle-${poseKey ?? "still"}`} className="north-pose-idle">{children}</div>
    </div>
  );
}
