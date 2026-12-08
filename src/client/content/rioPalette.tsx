import type { CSSProperties } from 'react';

const FILTER_ID = 'rio-white-feathers';
export const rioFeatherFilter: CSSProperties['filter'] = 'url(#' + FILTER_ID + ')';

/** Render-only palette match to Rio's white grounded key. No cel is redrawn or resampled. */
export function RioFeatherPalette() {
  return <svg width="0" height="0" aria-hidden="true" focusable="false"
    style={{ position: 'absolute', pointerEvents: 'none' }}>
    <defs>
      <filter id={FILTER_ID} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {/* The intersection selects eggshell-colored feather planes, not cool violet, gold or tan. */}
        <feColorMatrix in="SourceGraphic" result="redWarmth" type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  25.5 0 -25.5 0 -.4" />
        <feColorMatrix in="SourceGraphic" result="greenWarmth" type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 31.875 -31.875 0 -.125" />
        <feColorMatrix in="SourceGraphic" result="muted" type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -21.25 0 21.25 0 5.33333" />
        <feColorMatrix in="SourceGraphic" result="light" type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.8071 6.0792 .6137 0 -3.16667" />
        <feComposite in="redWarmth" in2="greenWarmth" operator="in" result="warm" />
        <feComposite in="warm" in2="muted" operator="in" result="warmIvory" />
        <feComposite in="warmIvory" in2="light" operator="in" result="featherMask" />
        {/* Keep the original luminance differences; lift them into the neutral/cool-gray range. */}
        <feColorMatrix in="SourceGraphic" result="snow" type="matrix"
          values=".19134 .64368 .06498 0 .12549  .19134 .64368 .06498 0 .14510  .19134 .64368 .06498 0 .18824  0 0 0 1 0" />
        <feComposite in="snow" in2="featherMask" operator="in" result="snowFeathers" />
        <feComposite in="SourceGraphic" in2="featherMask" operator="out" result="originalColors" />
        {/* Add complementary premultiplied layers instead of increasing edge alpha with 'over'. */}
        <feComposite in="snowFeathers" in2="originalColors" operator="arithmetic" k2="1" k3="1" />
      </filter>
    </defs>
  </svg>;
}
