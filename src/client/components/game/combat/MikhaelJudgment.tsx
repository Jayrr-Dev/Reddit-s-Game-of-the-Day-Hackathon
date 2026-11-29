import { useId } from 'react';
import { MIKHAEL_FINAL_JUDGMENT } from '../../../../shared/game/heroes';
import { MagicCircle } from '../fx/MagicCircle';
import './mikhael-judgment.css';

const RIFT = 'M6 58 77 46 135 34 206 39 247 22 319 34 367 16 426 31 468 20 495 28 548 11 585 24 642 19 682 32 754 27 799 43 864 37 920 53 994 61 929 69 880 86 828 80 773 99 721 87 664 106 613 88 558 110 503 93 448 101 405 83 344 96 291 77 240 87 183 73 128 77 73 64Z';

/** The cut outlasts the beam: a still opening in the moving storm. */
export function RaptureScar() {
  const id = useId();
  return <svg className="rapture-scar" data-rapture-scar viewBox="0 0 1000 120"
    preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id={id}>
        <stop offset=".25" stopColor="#0b0a17" />
        <stop offset=".72" stopColor="#261b34" />
        <stop offset="1" stopColor="#5f4b76" />
      </radialGradient>
    </defs>
    <path d={RIFT} className="rapture-scar-rim" />
    <path d={RIFT} fill={`url(#${id})`} stroke="#ffe4a1" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    <path d="M263 51h2m87 11h3m71-16h1m34 28h2m46-24h4m57 12h1m31-22h2m59 33h2m50-16h2m43 12h1m51-10h1"
      stroke="#fff6d2" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>;
}

/** One sky seal and one continuous beam; only its pressure ripples retrigger. */
export function MikhaelJudgment({ beat, closing }: { beat: number; closing: boolean }) {
  const firing = beat >= 0;
  return <div className="mikhael-judgment" data-judgment-beat={beat}
    data-firing={firing || undefined} data-closing={closing || undefined}>
    <div className="mikhael-judgment-haze" />
    <div className="mikhael-judgment-seal">
      <MagicCircle complexity="complex" seed={281} color="#ffe6a1" />
    </div>
    {firing && <div className="mikhael-judgment-beam" aria-hidden="true">
      <div key={beat} className="mikhael-judgment-pressure" />
    </div>}
    {!firing && <div className="mikhael-judgment-title" role="status">{MIKHAEL_FINAL_JUDGMENT}</div>}
  </div>;
}
