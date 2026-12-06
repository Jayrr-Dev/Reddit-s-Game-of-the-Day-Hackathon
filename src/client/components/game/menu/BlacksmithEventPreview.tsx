import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BLACKSMITH_EVENT_CONQUEST_VERSION } from '../../../../shared/game/conquestAreas';
import { createRun, runReducer, type RunAction, type RunState } from '../../../../shared/game/run';
import { rollBlacksmithStock } from '../../../../shared/game/sinCurios';
import { starterDeck } from '../../../../shared/game/starters';
import { SinCurio } from '../SinCurio';

/** Use the actual Story reducer with sample cards and a separate preview wallet. */
function previewRun(): RunState {
  const run = createRun('blacksmith-preview', undefined, 0, 0, [], undefined, 1, undefined, false, BLACKSMITH_EVENT_CONQUEST_VERSION);
  return { ...run, hellGiftGold: 200, deck: starterDeck('Warrior'),
    phase: { kind: 'sin-curio', sin: 'sloth', explored: 1, offers: rollBlacksmithStock(19), blacksmith: { sloth: false } } };
}

export function BlacksmithEventPreview({ onClose, review }: { onClose: () => void; review?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [run, setRun] = useState(previewRun);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  const onAction = (action: RunAction) => action.type === 'sinCurioExit' ? onClose() : setRun(current => runReducer(current, action));
  return <dialog className="dev-event-preview" ref={dialog} aria-label="Blacksmith event preview"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="dev-event-review-bar"><button type="button" onClick={onClose}>Back to events</button>{review}</div>
    <SinCurio run={run} onAction={onAction}/>
  </dialog>;
}
