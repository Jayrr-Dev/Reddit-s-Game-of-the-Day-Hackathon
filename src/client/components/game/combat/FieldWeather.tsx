// ===================================================================
// FIELD WEATHER
// Weather over the battlefield (content/fieldWeather says which fights
// have any). Mist lifts the fight into the clouds, in layers styled in
// fieldMist.css, back to front:
//   sky     a storm sky that hides the map
//   storm   dark cloud hanging from the top of the sky
//   far     a thin pale ribbon along the horizon
//   mid     a bigger bank rolling in under the far row
//   floor   the cloud the heroes stand on
//   near    a thin bank drifting in front of everyone
// Each bank drifts at its own speed, so the cloud has depth. All of it
// ignores taps and fades in when the fight begins.
// ===================================================================

import './fieldMist.css';

import { MagicCircle } from '../fx/MagicCircle';
import type { Weather } from '../../../content/fieldWeather';

// --- CONSTANTS ---
/**
 * Where the layers sit among the field's own (BattlefieldView: backdrop
 * 0, the back row 2, the front row 4): `behind` goes over the scenery
 * and under the heroes, `inFront` over everyone.
 */
const LAYER = { behind: 1, inFront: 5 } as const;

/** The banks behind the heroes, back to front. */
const BANKS_BEHIND = ['storm', 'far', 'mid', 'floor'] as const;

// --- COMPONENT ---
/** Ground currents hold during the spell; the bright forks fire on each pulse. */
function ElectricField({ pulse }: { pulse?: number | undefined }) {
  return <div className="field-land-storms" aria-hidden="true" data-land-of-storms="">
    <svg viewBox="0 0 1000 310" preserveAspectRatio="none" className="field-storm-currents">
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <path d="M0 240 118 214 159 194 248 198 306 162 403 156 474 119 559 128 611 104 724 95 875 71 1000 50M80 310 215 278 324 280 413 234 515 225 581 178 684 181 759 149 860 151 1000 117" />
        <path opacity=".6" d="M70 171 180 150 237 155 308 126 376 128 450 102 556 95 624 78 728 70M345 309 437 279 538 282 623 248 714 252 811 214 913 223 1000 188M246 198l-16 24 66 8-15 24M610 104l86 17 34-14 78 6M515 225l-15 29 91 15-17 36M860 151l26 22-40 12 74 17" />
      </g>
    </svg>
    <svg key={pulse} viewBox="0 0 1000 360" preserveAspectRatio="none" className="field-storm-forks">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path d="M250 0 219 77 265 86 224 172 243 168 185 267m39-95-43 10-19 41" />
        <path d="M527 0 498 68 538 62 463 160 497 147 470 234m28-166-46 30-31-6m76 55 29 29 51 16" />
        <path d="M805 0 782 93 824 88 776 162 800 157 770 232m6-70-54 17-27 43" />
      </g>
    </svg>
  </div>;
}

/** Draws the field's weather, if it has any. */
export const FieldWeather = ({ weather, overArena = false, pulse }: { weather: Weather | undefined; overArena?: boolean; pulse?: number | undefined }) => {
  if (weather === 'storm') return <ElectricField pulse={pulse} />;
  if (weather === 'snow') return <>
    <div className="field-whiteout-seal" aria-hidden="true"><MagicCircle complexity="large" seed={5} color="#b8edff" placement="ground" /></div>
    <div className="field-whiteout-snow" aria-hidden="true" />
  </>;
  if (weather !== 'mist') return null;
  return (
    <>
      <div
        aria-hidden="true" className="field-mist field-mist-sky"
        style={{ zIndex: LAYER.behind, ...(overArena ? { opacity: .22 } : {}) }}
      />
      {BANKS_BEHIND.map((bank) => (
        <div
          key={bank}
          aria-hidden="true" className={`field-mist field-mist-bank field-mist-${bank}`}
          style={{ zIndex: LAYER.behind, ...(overArena ? { opacity: .85 } : {}) }}
        />
      ))}
      <div
        aria-hidden="true" className="field-mist field-mist-bank field-mist-near"
        style={{ zIndex: LAYER.inFront }}
      />
    </>
  );
};
