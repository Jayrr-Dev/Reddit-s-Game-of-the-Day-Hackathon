// Shared low-poly sprite geometry for Benny's card and animated battlefield poses.
type BennyFacet = readonly [fill: string, outline: string];

export const BENNY_FEET: readonly BennyFacet[] = [
  ['#497c9b', 'M32 69 44 72 45 81 39 87 25 87 21 83 25 76Z'],
  ['#a8d9ec', 'M25 76 35 73 44 76 39 81 22 82Z'],
  ['#497c9b', 'M52 72 64 69 71 76 75 82 70 87 57 87 51 81Z'],
  ['#97c7dd', 'M53 76 63 73 71 76 74 81 58 81Z'],
];

export const BENNY_CORE: readonly BennyFacet[] = [
  ['#3380a5', 'M47 13 61 16 73 22 81 34 84 48 79 63 69 74 56 80 42 80 28 75 18 66 12 54 12 40 17 29 26 20 38 15Z'],
  ['#99dbed', 'M26 20 38 15 47 13 61 16 73 22 67 29 53 37 33 32 19 33Z'],
  ['#dff8fc', 'M27 23 43 16 54 16 65 21 56 23 47 25 37 23 26 29Z'],
  ['#7cc7e2', 'M19 33 33 32 53 37 56 53 42 65 23 60 12 50 12 40Z'],
  ['#549ec1', 'M53 37 67 29 73 22 81 34 84 48 74 55 56 53Z'],
  ['#286386', 'M42 65 56 53 74 55 79 63 69 74 56 80 42 80 28 75 23 60Z'],
  ['#bcebf3', 'M33 32 53 37 56 53 42 65 40 56 49 50 47 40Z'],
  ['#e3fbff', 'M43 32 51 33 57 40 55 49 49 45 45 38 37 36Z'],
  ['#83bbd1', 'M61 59 73 58 68 67 57 73 51 72 57 67Z'],
];

export const BENNY_ARM: readonly BennyFacet[] = [
  ['#438bad', 'M16 43 24 46 23 60 17 72 7 73 3 67 5 54Z'],
  ['#9cdded', 'M5 54 16 43 24 46 21 55 14 60 5 59Z'],
  ['#c8f1f8', 'M5 59 14 60 17 66 10 69 4 65Z'],
  ['#317092', 'M17 66 21 55 23 60 17 72 7 73 10 69Z'],
];

const facets = (parts: readonly BennyFacet[]) =>
  parts.map(([fill, d]) => '<path fill="' + fill + '" d="' + d + '"/>').join('');

export const ICE_BENNY_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" stroke="#255573" stroke-width="1.35" stroke-linejoin="round">' +
  '<ellipse cx="48" cy="87" rx="33" ry="4" fill="#163753" opacity=".4" stroke="none"/>' +
  facets(BENNY_FEET) + facets(BENNY_CORE) + facets(BENNY_ARM) +
  '<g transform="translate(96 0) scale(-1 1)">' + facets(BENNY_ARM) + '</g></svg>';
