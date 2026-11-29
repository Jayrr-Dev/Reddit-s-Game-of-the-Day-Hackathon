import skyEye from '../../../assets/terrain/boss/mikhael-citadel-storm-eye.webp';
import { useProgressiveImage } from '../../../hooks/useProgressiveImage';
import './mikhaelArenaMotion.css';

// --- ROTATING BACKGROUND ---
/** Paints only clouds so the original terrain can be composed separately. */
export function MikhaelStormSky() {
  const eye = useProgressiveImage(skyEye);
  return <div className="taxiarch-vortex-window" data-taxiarch-layer="storm-background" aria-hidden="true">
    <div className="taxiarch-vortex-perspective">
      <div className="taxiarch-vortex-disc" style={{ backgroundImage: 'url("' + eye.src + '")' }} />
    </div>
  </div>;
}

// --- DEPTH MARKERS ---
const WATCHERS = [[14, 16, .53], [23, 24, .37], [32, 15, .41], [68, 19, .39], [78, 23, .43], [88, 15, .52]] as const;

/** The Host hovers on either side. Only the Taxiarch's arena owns this layer. */
export function MikhaelArenaMotion() {
  return <div className="taxiarch-skies" aria-hidden="true">
    <div className="taxiarch-sky-rays" />
    <svg className="taxiarch-watch" viewBox="0 0 100 100" preserveAspectRatio="none">
      {WATCHERS.map(([x, y, scale], i) => <g key={x} transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
        <g className="taxiarch-watch-float" style={{ animationDelay: -i * .73 + 's' }}>
          <path d="M0-2C-3-6-6-6-8-8c1.4 5.9 4.6 8.4 7.7 7l-.9 2 .9 3h.6l.9-3-.9-2C3.4.4 6.6-2.1 8-8 6-6 3-6 0-2Z" fill="currentColor" />
          <ellipse cy="-4" rx="1.4" ry=".65" fill="none" stroke="currentColor" strokeWidth=".28" />
        </g>
      </g>)}
    </svg>
    <div className="taxiarch-clouds" />
  </div>;
}

const SKY_EYE = [500, 182] as const;
const SKY_BRANCHES = [
  'M500 182 438 151 408 164 352 117 301 126 244 81 216 99 146 61 103 68 30 38 M352 117 329 77 283 72 266 43 M244 81 191 123 119 129 70 157',
  'M500 182 554 156 582 168 617 125 680 137 724 92 777 104 829 69 876 83 959 47 M617 125 657 72 707 66 727 42 M777 104 801 139 867 143 909 170',
] as const;
const SKY_RAIN = [
  'M500 182 493 266 524 307 484 390 519 438 479 550 515 621 500 833',
  'M500 182 387 218 396 293 324 371 335 433 261 531 278 602 218 748 M324 371 272 376 236 413',
  'M500 182 577 239 559 312 632 397 607 467 687 563 660 631 750 773 M632 397 695 420 720 467',
  'M387 218 312 239 295 305 212 370 222 421 161 519 171 624',
  'M577 239 664 257 683 307 767 343 743 416 861 505 837 638',
  'M438 151 387 197 350 204 306 254 258 274 204 345 112 411 70 515',
  'M554 156 614 186 644 215 724 241 747 288 813 302 880 359 933 497',
] as const;

/** One sky effect per contact; the arena and HUD are never covered by a white flash. */
export function MikhaelStormCharge({ beat }: { beat: -1 | 0 | 1 | 2 }) {
  const arcs = beat === 2 ? SKY_BRANCHES : beat === 0 ? [SKY_BRANCHES[0]] : beat === 1 ? [SKY_BRANCHES[1]] : [];
  return <div className="mikhael-storm-charge" data-mikhael-storm-beat={beat} aria-hidden="true">
    <div className="mikhael-storm-illumination" />
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="mikhael-storm-web">
      {arcs.map(path => <path key={path} d={path} className="mikhael-sky-arc" vectorEffect="non-scaling-stroke" />)}
      <ellipse cx={SKY_EYE[0]} cy={SKY_EYE[1]} rx="15" ry="8" className="mikhael-storm-core" />
      {beat === 2 && SKY_RAIN.map((path, index) => <g key={path} className="mikhael-storm-rain" style={{animationDelay: index * 28 + 'ms'}}>
        <path d={path} className="mikhael-rain-glow" vectorEffect="non-scaling-stroke" />
        <path d={path} className="mikhael-rain-core" vectorEffect="non-scaling-stroke" />
      </g>)}
    </svg>
  </div>;
}
