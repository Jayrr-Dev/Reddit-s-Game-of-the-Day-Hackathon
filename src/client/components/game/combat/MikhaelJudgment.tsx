import { useId } from 'react';
import skyArt from '../../../assets/terrain/boss/mikhael-rapture-sky.webp';
import { MIKHAEL_FINAL_JUDGMENT, MIKHAEL_RAPTURE_SKY_OPEN } from '../../../../shared/game/heroes';
import { useProgressiveImage } from '../../../hooks/useProgressiveImage';
import { MagicCircle } from '../fx/MagicCircle';
import './mikhael-judgment.css';

/** Preload the new sky during the fight and retain it after the beam goes out. */
export function RaptureSky({ open }: { open: boolean }) {
  const art = useProgressiveImage(skyArt);
  if (!open) return null;
  return <div className="rapture-sky" data-rapture-sky>
    <div className="rapture-cloud-plate" style={{ backgroundImage: `url("${art.src}")` }} />
  </div>;
}

/** Draw a single white-gold shaft, thin at the distant eye and wide in the foreground. */
function RaptureBeam() {
  const id = useId();
  return <svg className="rapture-beam-shape" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id={id + '-core'}>
        <stop stopColor="#e5a550" stopOpacity="0" />
        <stop offset=".27" stopColor="#ffdb94" stopOpacity=".20" />
        <stop offset=".45" stopColor="#fff1d4" stopOpacity=".83" />
        <stop offset=".5" stopColor="#fffdf4" />
        <stop offset=".55" stopColor="#fff3dc" stopOpacity=".81" />
        <stop offset=".75" stopColor="#ffdb94" stopOpacity=".17" />
        <stop offset="1" stopColor="#e5a550" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M49.4 0 C47 31 37 66 21 100 H79 C63 66 53 31 50.6 0Z"
      fill={`url(#${id}-core)`} className="rapture-beam-stream" />
    <path d="M50 0 C48 42 40 71 32 99 M50 0 C51 33 55 55 64 90
      M50 0 C48 42 44 69 41 95 M50 0 C54 41 59 72 70 100"
      fill="none" stroke="#fff2cc" strokeWidth=".42" className="rapture-beam-filaments" />
  </svg>;
}

/** The standard complex circle and the new sky use the same eye position. */
export function MikhaelJudgment({ beat, closing }: { beat: number; closing: boolean }) {
  const firing = beat !== -1;
  return <div className="mikhael-judgment" data-judgment-beat={beat}
    data-firing={firing || undefined} data-closing={closing || undefined}>
    <div className="rapture-seal">
      <MagicCircle complexity="complex" seed={281} color="#fff0ca" />
    </div>
    {firing && <div className="mikhael-judgment-beam" aria-hidden="true">
      <RaptureBeam />
      <div className="rapture-beam-hot-core" />
      <div className="rapture-near-light" />
    </div>}
    <div className="rapture-eye-source" />
    {!firing && <div className="rapture-title">{MIKHAEL_FINAL_JUDGMENT}</div>}
  </div>;
}

// --- WHITEOUT ---
/** Which flash a Rapture beat plays: the sky tearing open, the first full-power pulse, a later pulse, or the last. */
const whiteoutPhaseOf = (beat: number, closing: boolean) =>
  closing ? 'closing' : beat === MIKHAEL_RAPTURE_SKY_OPEN ? 'open' : beat === 0 ? 'full' : 'pulse';

/**
 * Washes the battlefield white while the beam fires at full power. It sits over the units
 * but inside the field, so the HP bar, hand and damage numbers stay readable.
 * Keyed by beat so every pulse restarts its flare.
 */
export function RaptureWhiteout({ beat, closing }: { beat: number | undefined; closing: boolean }) {
  const firing = beat !== undefined && (beat === MIKHAEL_RAPTURE_SKY_OPEN || beat >= 0);
  if (!firing) return null;
  return <div key={beat} className="rapture-whiteout" aria-hidden="true"
    data-rapture-whiteout={whiteoutPhaseOf(beat, closing)} />;
}
