// WAIT HOURGLASS
// The overlay a sealed Wait spell wears in hand: a white hourglass with the
// turns left printed across its middle, so the countdown reads at a glance.

type WaitHourglassProps = {
  turns: number;
};

/** A white hourglass with the remaining turn count on it. */
export const WaitHourglass = ({ turns }: WaitHourglassProps) => (
  <div data-wait-hourglass="" className="relative grid h-[96%] aspect-[3/4] place-items-center">
    <svg viewBox="0 0 60 80" className="wait-hourglass-svg absolute inset-0 size-full" aria-hidden="true">
      {/* Top and bottom caps */}
      <rect x="6" y="3" width="48" height="7" rx="3" />
      <rect x="6" y="70" width="48" height="7" rx="3" />
      {/* Glass: two bulbs meeting at a narrow neck */}
      <path className="wait-hourglass-glass" d="M12 10 H48 C48 26 36 34 33 40 C36 46 48 54 48 70 H12 C12 54 24 46 27 40 C24 34 12 26 12 10 Z" />
      {/* Sand: what is left on top, and the pile below */}
      <path className="wait-hourglass-sand" d="M18 20 H42 C40 28 33 33 30 38 C27 33 20 28 18 20 Z" />
      <path className="wait-hourglass-sand" d="M30 54 C36 58 43 62 44 68 H16 C17 62 24 58 30 54 Z" />
    </svg>
    <span data-wait-hourglass-count="" className="relative font-display font-black tabular-nums leading-none">{turns}</span>
  </div>
);
