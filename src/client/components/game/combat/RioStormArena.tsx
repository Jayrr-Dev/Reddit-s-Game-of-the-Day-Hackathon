import { useEffect, useState } from 'react';
import { startRioRainBed } from '../../../lib/gameAudio';
import { rioStormActive } from '../../../content/rioStorm';
import { RioStormWeather } from './RioStormWeather';

export function RioStormArena({ hp, maxHp, introducing }: { hp: number; maxHp: number; introducing: boolean }) {
  const [hasStorm, setHasStorm] = useState(false);
  const storm = !introducing && rioStormActive(hasStorm, hp, maxHp);
  useEffect(() => {
    if (storm && !hasStorm) setHasStorm(true);
  }, [storm, hasStorm]);
  useEffect(() => {
    if (!storm) return;
    return startRioRainBed();
  }, [storm]);
  return <RioStormWeather storm={storm} />;
}
