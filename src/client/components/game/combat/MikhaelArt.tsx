import { useId } from 'react';
import { MIKHAEL_FINAL_JUDGMENT } from '../../../../shared/game/heroes';
import { APOSTLES_GATE_NAME } from '../../../../shared/game/heavenGates';
import spearArt from '../../../assets/heroes/mikhael-taxiarch-spear.webp';
import { BODY_HEIGHT, BODY_WIDTH } from '../../../lib/heroFigure';
import type { HeroAction } from '../../../content/heroLooks';
import type { HeroSize } from '../../../../shared/game/types';
import { ProgressiveSvgImage } from '../../ui/ProgressiveImage';
import './mikhaelRig.css';
import { MikhaelIdleWind, MikhaelSwordRig } from './MikhaelSwordRig';

// --- REGISTRATION ---
// Trace the spear cel's armor and weapon separately from its painted wings.
// Keep the free hand and full spear shaft for the existing attack animation.
const SPEAR_BODY = 'M344 295 376 318 391 286 355 285 350 249 410 246 416 222 423 246 475 252 474 281 449 290 460 332 474 346 496 352 524 398 500 414 515 423 533 416 553 424 579 434 615 460 647 457 657 486 647 510 623 522 590 518 579 498 573 481 539 471 523 469 497 460 476 450 460 468 450 499 466 521 493 551 536 610 594 709 598 844H166V689L177 641 233 601 275 570 248 567 266 542 302 527 320 508 349 495 364 480 374 455 382 448 366 434 353 420 339 390 333 351Z';
// Keep both feather fans on each side together: same phase-one cel, timing and silhouette.
// The cel's lower fans are cut where they meet the sword arm and shield. At 3.64x
// that cut lands well outside the spear body and left a dark gap, so each side
// is pulled in and skewed (lower fan toward the body, upper fan outward) until
// the cut edge tucks behind the armor. The left cut also stops short of the
// phase-one sword blade, which used to show as a grey sliver by the boots.
const SWORD_IDLE_WINGS = [
  { clip: 'M0 0H300L319 159 324 174 320 184 312 196 309 219 300 236 280 262 268 304H0Z', from: [318, 181], to: [366, 344], skew: 14 },
  { clip: 'M704 0H400L386 152 378 169 376 182 387 194 412 209 425 224 418 304H704Z', from: [378, 181], to: [407, 347], skew: -24 },
] as const;
const PHASE_TWO_WING_SCALE = 3.64;
const SPEAR_ARM = 'M71 443 146 364 160 370 289 279 305 263 322 256 341 254 607 96 615 76 646 79 628 105 340 273 331 290 317 299 319 316 333 323 351 322 374 344 385 370 379 395 355 409 325 403 302 398 282 383 270 367 264 344 279 319 287 308 298 298 173 379 164 402Z';
const SPEAR_PIVOT = [343, 362] as const;

type Motion = 'idle' | 'ward' | 'quake' | 'double' | 'judgment' | 'rift' | 'bind' | 'gate' | 'last' | 'charge';
const ATTACK_MOTION: Readonly<Record<string, Motion>> = {
  "Marshal's Ward": 'ward',
  'Divide the Earth': 'quake',
  'Sword of the Host': 'double',
  "The Taxiarch's Sentence": 'judgment',
  'Light Through the Rift': 'rift',
  'Grasp of Heaven': 'bind',
  [APOSTLES_GATE_NAME]: 'gate',
  [MIKHAEL_FINAL_JUDGMENT]: 'gate',
  'Spear of the Last Seal': 'last',
};

/** Match Training and the field to the same choreography. */
function motionOf(action: HeroAction | null | undefined, spear: boolean): Motion {
  // Sword action clips stay disabled until their motion is approved.
  if (!action || !spear) return 'idle';
  if (action.skyChargeBeat !== undefined) return action.skyChargeBeat === 2 ? 'last' : 'charge';
  if (action.isCharging) return 'charge';
  const name = action.moveName?.replace(/^Phase 2\s*[^\w]+\s*/, '') ?? '';
  return ATTACK_MOTION[name] ?? (action.style === 'support' ? 'ward' : spear ? 'rift' : 'quake');
}

// --- FIGURE ---
/** The phase-one animated wings behind the independently pinned spear arm. */
export function MikhaelFigure({ size, phase, action }: { size: HeroSize; phase?: 2 | undefined; action?: HeroAction | null }) {
  const id = useId();
  const spear = phase === 2;
  const motion = motionOf(action, spear);
  const [armX, armY] = SPEAR_PIVOT;
  if (!spear) return <MikhaelSwordRig size={size} action={action} />;
  const art = '#' + id + '-image';
  const wings = '#' + id + '-sword-wings';
  return <svg className="mikhael-rig" data-mikhael-motion={motion} data-mikhael-sky-leg={action?.skyChargeBeat} data-mikhael-weapon={spear ? 'spear' : 'sword'}
    x={0} y={0} width={BODY_WIDTH[size]} height={BODY_HEIGHT} viewBox="-152 -75 1064 920"
    preserveAspectRatio="xMidYMax meet" overflow="visible">
    <defs>
      <g id={id + '-image'}><ProgressiveSvgImage href={spearArt} x={0} y={0} width={760} height={940} /></g>
      <g id={id + '-sword-wings'}>
        <MikhaelIdleWind />
      </g>
      <filter id={id + '-ivory'} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix"
          values=".84 .16 .025 0 .078  .105 .86 .045 0 .075  .072 .20 .73 0 .074  0 0 0 1 0" />
      </filter>
      <mask id={id + '-body'} maskUnits="userSpaceOnUse" x={0} y={0} width={760} height={940}>
        <path d={SPEAR_BODY} fill="white" />
        <path d={SPEAR_ARM} fill="black" />
      </mask>
      <clipPath id={id + '-arm'}><path d={SPEAR_ARM} /></clipPath>
      {SWORD_IDLE_WINGS.map(({ clip }, index) => <clipPath key={index} id={id + '-wing' + index}>
        <path d={clip} />
      </clipPath>)}
    </defs>
    <g>
      <g className="mikhael-rig-stance" style={{ transformOrigin: '380px 805px' }}>
        {SWORD_IDLE_WINGS.map(({ from, to: [x, y], skew }, index) => <g key={index} data-phase-one-wing
          transform={`translate(${x} ${y}) skewX(${skew}) scale(${PHASE_TWO_WING_SCALE}) translate(${-from[0]} ${-from[1]})`}>
          <use href={wings} clipPath={`url(#${id}-wing${index})`} filter={`url(#${id}-ivory)`} />
        </g>)}
        <use href={art} mask={'url(#' + id + '-body)'} />
        <g className="mikhael-rig-arm" style={{ transformOrigin: armX + 'px ' + armY + 'px' }}>
          <use href={art} clipPath={'url(#' + id + '-arm)'} />
          <circle data-mikhael-spear-origin cx="318" cy="261" r="5" opacity="0" />
        </g>
      </g>
      {motion !== 'idle' && <g className="mikhael-rig-effect" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M310 252 Q403 283 632 351 M322 275L559 344 M332 238L500 266" stroke="var(--color-accent-hover)" strokeWidth="9" />
      </g>}
    </g>
  </svg>;
}
