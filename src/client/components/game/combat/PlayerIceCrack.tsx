import type { Ref } from 'react';

const CRACKS = [
  'M495 333 454 272 402 239 372 175 313 151 281 91 183 58 110 0 M454 272 444 206 480 172 473 107 493 60 478 0 M402 239 337 254 299 221 213 219 168 175 79 152 0 163',
  'M498 331 529 273 587 237 608 186 670 152 687 99 773 66 811 0 M587 237 650 250 697 212 768 208 808 162 882 136 1000 107 M608 186 589 129 618 91 606 51 641 0',
  'M497 335 567 346 621 324 673 343 745 325 794 361 867 344 920 387 1000 369 M673 343 713 391 783 405 814 449 897 473 1000 532',
  'M496 336 532 385 579 419 594 476 651 505 679 563 725 600 M579 419 643 404 698 435 731 482 808 508 854 554 950 600 M532 385 515 449 540 501 519 551 529 600',
  'M493 339 437 381 397 410 359 472 298 512 261 557 194 600 M397 410 328 400 276 446 207 449 165 500 79 537 0 530 M437 381 461 442 450 485 468 535 437 600',
  'M492 333 420 322 353 348 286 311 202 332 135 293 64 307 0 266 M353 348 317 387 276 369 231 389 M420 322 385 298 387 271 M567 346 585 372 622 380 M372 175 331 185 317 167 M670 152 720 164 755 130',
];
const SPLINTERS = ['495,333 437,381 470,359', '498,331 529,273 533,306', '497,335 567,346 538,354', '496,336 532,385 497,365', '495,333 454,272 480,295', '492,333 420,322 452,343'];

export function PlayerIceCrack({ layer }: { layer: Ref<SVGSVGElement> }) {
  return <svg ref={layer} className="player-ice-crack" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
    <g className="player-ice-crack__facets" fill="#b9eaff" opacity=".16">
      <path d="M0 0h110l73 58 98 33 32 60-100 68-45-44L0 163ZM811 0h189v107l-118 29-74 26-40 46-71 4-47 38-63-13 21-51 62-34 17-53 86-33ZM0 530l79 7 86-37 42-51 69-3 52-46 69 10-38 62-61 40-37 45-67 43H0ZM1000 532v68h-50l-96-46-46-46-77-26-33-47 85-30 31 44 83 24Z" />
    </g>
    <g className="player-ice-crack__lines" fill="none" strokeLinejoin="round" strokeLinecap="round">
      {CRACKS.map(path => <path key={path} d={path} stroke="#1e4762" strokeOpacity=".82" strokeWidth="3" vectorEffect="non-scaling-stroke" />)}
      {CRACKS.map(path => <path key={path} d={path} stroke="#d8f7ff" strokeOpacity=".91" strokeWidth="1.1" vectorEffect="non-scaling-stroke" transform="translate(-1 -1)" />)}
    </g>
    <g fill="#d2f3ff" stroke="#f0fbff" strokeWidth="1" className="player-ice-crack__shards">
      {SPLINTERS.map(points => <polygon key={points} points={points} />)}
    </g>
  </svg>;
}
