import { useEffect, useRef, useState } from 'react';
import { playSound } from '../../../lib/gameAudio';
import './rio-storm-weather.css';

const FIRST_LIGHTNING_MS = 4500;
const THUNDER_DELAY_MS = 280;
const BOLT_LIFE_MS = 430;

const SKY_BOLTS = [
  'M328 -8 360 30 336 56 390 74 367 95 424 133 M365 62 409 41 457 49 477 35 M387 83 429 91 464 123',
  'M687 -4 654 32 676 52 615 74 641 94 581 134 M660 35 614 40 592 22 547 33 M637 90 679 99 710 126',
  'M498 -9 469 22 502 49 455 65 474 87 422 112 M483 41 528 54 564 43 614 63 M458 68 417 76 402 100',
] as const;

/** Atmospheric weather only. It never targets a unit, adds Shock, or changes combat. */
export function RioStormWeather({ storm }: { storm: boolean }) {
  const sky = useRef<HTMLDivElement>(null);
  const [strike, setStrike] = useState<number | null>(null);

  useEffect(() => {
    if (!storm) return;
    let next: number;
    let clap: number | undefined;
    let fade: number | undefined;
    let count = 0;
    const canPresent = () => !!sky.current && !document.hidden && !sky.current.closest('[inert]');
    const scheduleStrike = () => {
      if (canPresent()) {
        const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (motion) {
          setStrike(count++ % SKY_BOLTS.length);
          fade = window.setTimeout(() => setStrike(null), BOLT_LIFE_MS);
        }
        // A separate distant clap; the normal SFX bus still owns volume and mute.
        clap = window.setTimeout(() => {
          if (canPresent()) playSound('stormThunderClap', .86, .61);
        }, THUNDER_DELAY_MS);
      }
      next = window.setTimeout(scheduleStrike, 11500 + Math.random() * 6500);
    };
    next = window.setTimeout(scheduleStrike, FIRST_LIGHTNING_MS);
    return () => {
      window.clearTimeout(next);
      window.clearTimeout(clap);
      window.clearTimeout(fade);
      setStrike(null);
    };
  }, [storm]);

  return <>
    <div ref={sky} className="rio-storm-sky" data-rio-weather={storm ? 'storm' : 'cloudy'} aria-hidden="true">
      <div className="rio-storm-color" />
      <div className="rio-storm-bank rio-storm-bank--far" />
      <div className="rio-storm-bank rio-storm-bank--near" />
      {strike !== null && storm && <div className="rio-storm-strike" data-rio-sky-lightning="">
        <div className="rio-storm-flash" />
        <svg className="rio-storm-bolt" viewBox="0 0 1000 160" preserveAspectRatio="xMidYMin meet">
          <path d={SKY_BOLTS[strike]} />
        </svg>
      </div>}
    </div>
    {storm && <>
      <div className="rio-storm-rain rio-storm-rain--far" data-rio-rain="far" aria-hidden="true" />
      <div className="rio-storm-rain rio-storm-rain--near" data-rio-rain="near" aria-hidden="true" />
    </>}
  </>;
}
