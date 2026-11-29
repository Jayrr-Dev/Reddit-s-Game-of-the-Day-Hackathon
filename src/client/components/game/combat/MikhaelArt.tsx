import { useId } from 'react';
import { MIKHAEL_FINAL_JUDGMENT } from '../../../../shared/game/heroes';
import { APOSTLES_GATE_NAME } from '../../../../shared/game/heavenGates';
import swordIdleArt from '../../../assets/heroes/mikhael-rig-idle.webp';
import spearArt from '../../../assets/heroes/mikhael-taxiarch-spear.webp';
import { BODY_HEIGHT, BODY_WIDTH } from '../../../lib/heroFigure';
import type { HeroAction } from '../../../content/heroLooks';
import type { HeroSize } from '../../../../shared/game/types';
import { ProgressiveSvgImage } from '../../ui/ProgressiveImage';
import './mikhaelRig.css';
import { MikhaelSwordRig } from './MikhaelSwordRig';

// --- REGISTRATION ---
// Trace the spear cel's armor and weapon separately from its painted wings.
// Keep the free hand and full spear shaft for the existing attack animation.
const SPEAR_BODY = 'M344 295 376 318 391 286 355 285 350 249 410 246 416 222 423 246 475 252 474 281 449 290 460 332 474 346 496 352 524 398 500 414 515 423 533 416 553 424 579 434 615 460 647 457 657 486 647 510 623 522 590 518 579 498 573 481 539 471 523 469 497 460 476 450 460 468 450 499 466 521 493 551 536 610 594 709 598 844H166V689L177 641 233 601 275 570 248 567 266 542 302 527 320 508 349 495 364 480 374 455 382 448 366 434 353 420 339 390 333 351Z';
// Phase-one cel coordinates. The cut is at the shoulder, behind the spear armor.
const SWORD_IDLE_WINGS = [
  { clip: 'M0 0H305L319 164 323 175 314 187 310 193 281 199 262 197 239 204 212 205 182 212 142 224 0 220Z', from: [318, 178], to: [318, 341], scale: [1.83, 1.73] },
  { clip: 'M704 0H399L382 160 373 176 378 191 398 193 423 197 455 197 491 205 522 211 555 216 704 208Z', from: [378, 178], to: [458, 347], scale: [1.83, 1.73] },
  { clip: 'M0 279L105 244 139 233 173 222 188 215 211 210 240 205 259 200 273 203 289 211 309 208 303 226 295 242 280 319H0Z', from: [306, 221], to: [351, 437], scale: [1.89, 1.61] },
  { clip: 'M704 278L628 271 544 235 525 220 488 212 468 203 448 200 426 204 404 216 410 245 425 318H704Z', from: [415, 220], to: [475, 451], scale: [1.80, 1.61] },
] as const;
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
/** Four independently hinged wings and a pinned weapon arm, on one alpha sprite. */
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
        <ProgressiveSvgImage href={swordIdleArt} x={0} y={0} width={704} height={396} />
      </g>
      <filter id={id + '-ivory'} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix"
          values=".62 .31 .05 0 .12  .20 .72 .06 0 .116  .16 .34 .49 0 .108  0 0 0 1 0" />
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
        {SWORD_IDLE_WINGS.map(({ from, to: [x, y], scale }, index) => <g key={index} className="mikhael-rig-wing"
          data-wing={index} data-phase-one-wing style={{ transformOrigin: x + 'px ' + y + 'px' }}>
          <g transform={`translate(${x} ${y}) scale(${scale.join(' ')}) translate(${-from[0]} ${-from[1]})`}>
            <use href={wings} clipPath={`url(#${id}-wing${index})`} filter={`url(#${id}-ivory)`} />
          </g>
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
