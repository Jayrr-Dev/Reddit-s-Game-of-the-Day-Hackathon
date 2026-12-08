import { useEffect, useState } from 'react';
import { CUPS_PRIZE, CUPS_STAKE, CUP_NAMES, CUP_SHUFFLES, cupShuffleFrames } from '../../../shared/game/storyCurioLuck';
import { EncounterChoice } from './EncounterScene';
import './curioWagerVisual.css';

const COVER_MS = 650;
const SWAP_MS = 540;

export function CurioCups({ destination, picked, gold, onStart, onPick, onLeave }: {
  destination: number | undefined; picked: number | undefined; gold: number;
  onStart: () => void; onPick: (position: 0 | 1 | 2) => void; onLeave: () => void;
}) {
  const [step, setStep] = useState(0);
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const frames = cupShuffleFrames(destination ?? -1);
  const finished = picked !== undefined || (destination !== undefined && (reduced || step >= frames.length + 1));
  const covered = destination !== undefined && step > 0 && picked === undefined && !reduced;
  const frame = finished ? frames.at(-1)! : frames[Math.max(0, step - 1)] ?? frames[0]!;
  useEffect(() => {
    if (destination === undefined || finished) return;
    const timer = window.setTimeout(() => setStep(step + 1), step === 0 ? COVER_MS : SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [destination, finished, step]);

  const ballPosition = frame.indexOf(1);
  return <>
    <div className="curio-cups-board" aria-hidden="true">
      {[0, 1, 2].map(cup => {
        const position = frame.indexOf(cup);
        const prior = frames[Math.max(0, step - 2)]?.indexOf(cup) ?? position;
        const moves = covered && !finished && step >= 2 && prior !== position;
        const raised = picked !== undefined ? picked === position || cup === 1 : !covered && !reduced;
        return <div className="curio-cup" key={cup} style={{left: (100 * (position + .5) / 3) + '%'}}>
          <svg key={step} data-arc={moves ? (prior > position ? 'up' : 'down') : undefined}
            data-raised={raised || undefined} viewBox="0 0 70 60" fill="none">
            <path d="M20 9h30l9 40c-15 6-33 6-48 0L20 9Z" fill="#8f6132" stroke="#e8bd77" strokeWidth="2.5"/>
            <path d="M22 15h26m-31 27c12 4 24 4 36 0M28 20l-4 18" stroke="#e8bd77" strokeWidth="2" opacity=".65"/>
            <ellipse cx="35" cy="9" rx="15" ry="4.5" fill="#b17b43" stroke="#e8bd77" strokeWidth="2"/>
          </svg>
        </div>;
      })}
      {(!covered || picked !== undefined) && (!reduced || picked !== undefined) &&
        <i className="curio-cup-ball" style={{left: (100 * (ballPosition + .5) / 3) + '%'}}/>}
    </div>
    {destination === undefined ? <>
      <EncounterChoice label="Start the Shuffle" goldCost={CUPS_STAKE} disabled={gold < CUPS_STAKE}
        detail={'Watch the cups, then pick one. Find the ball to receive ' + CUPS_PRIZE + ' Gold total.'} onClick={onStart}/>
      <EncounterChoice label="Leave" onClick={onLeave}/>
    </> : picked === undefined && <>
      <p className="curio-cups-instruction" role="status">{!finished ? (step === 0 ? 'The ball starts under the middle cup.' : 'Watch the cups…') :
        reduced ? 'The ball started in the middle. Follow the four swaps below.' : 'Which cup hides the ball?'}</p>
      {reduced && finished && <p className="curio-cups-instruction">
        {CUP_SHUFFLES[destination]?.map(([a, b]) => CUP_NAMES[a] + ' ↔ ' + CUP_NAMES[b]).join(' · ')}
      </p>}
      {finished && <div className="curio-cup-picks" role="group" aria-label="Pick one cup">
        {([0, 1, 2] as const).map(position =>
          <EncounterChoice key={position} label={CUP_NAMES[position] + ' Cup'} onClick={() => onPick(position)}/>)}
      </div>}
    </>}
  </>;
}
