import { useEffect, useState } from 'react';
import type { Point } from '../../../hooks/useCardDrag';
import { playSound } from '../../../lib/gameAudio';
import { FuneralMeteor } from './FuneralMeteor';
import { MeteorBlast } from './FuneralStarImpact';

export type CataclysmStrike = { id: string; point: Point; size: number; delay: number };

function CataclysmMeteor({ strike, flight, reduced, lead, onLand }: {
  strike: CataclysmStrike; flight: number; reduced: boolean; lead: boolean;
  onLand: (strike: CataclysmStrike) => void;
}) {
  const [stage, setStage] = useState<'waiting' | 'falling' | 'landed'>(strike.delay ? 'waiting' : 'falling');
  useEffect(() => {
    const launch = strike.delay > 0 ? window.setTimeout(() => setStage('falling'), strike.delay) : undefined;
    const land = window.setTimeout(() => {
      setStage('landed');
      onLand(strike);
      if (!reduced || lead) playSound('barrelExplosion', lead ? .38 : .21, 1.14);
    }, strike.delay + flight);
    return () => { window.clearTimeout(launch); window.clearTimeout(land); };
  }, [strike, flight, lead, onLand, reduced]);
  return <>
    {stage === 'falling' && !reduced && <FuneralMeteor {...strike.point} size={strike.size * 1.15} duration={flight} />}
    {!reduced && stage === 'landed' && <div className="absolute" style={{left: strike.point.x, top: strike.point.y}}>
      <MeteorBlast size={strike.size} />
    </div>}
  </>;
}

export function CataclysmImpact({ strikes, flight, reduced, onLand, onDone }: {
  strikes: readonly CataclysmStrike[]; flight: number; reduced: boolean;
  onLand: (strike: CataclysmStrike) => void; onDone: () => void;
}) {
  useEffect(() => {
    const done = window.setTimeout(onDone, (strikes.at(-1)?.delay ?? 0) + flight + 1600);
    return () => window.clearTimeout(done);
  }, [strikes, flight, onDone]);
  return <div className="pointer-events-none fixed inset-0 z-[43]" aria-hidden="true">
    {strikes.map((strike, index) => <CataclysmMeteor key={strike.id} {...{ strike, flight, reduced, onLand }} lead={index === 0} />)}
  </div>;
}
