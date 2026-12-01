import { useState } from 'react';
import { getCard } from '../../../shared/game/cards';
import type { RunAction, RunState } from '../../../shared/game/run';
import { restHealPercent, REST_MINIMUM_DECK, REST_STASH_CAPACITY } from '../../../shared/game/restSites';
import meadow from '../../assets/terrain/forest.webp';
import { CardView } from './CardView';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { InnIllustration } from './VillageInterior';
import './restSite.css';

type RestSiteProps = { run: RunState; onAction: (action: RunAction) => void };

/** The map pause before a boss, at a roadside campfire, or at the Wayside Inn. */
export function RestSite({ run, onAction }: RestSiteProps) {
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const { area, phase } = run;
  if (!area || phase.kind !== 'rest-site') return null;
  const { outcome, style, resume, returned } = phase;
  const inn = style === 'inn';
  const capacity = Math.max(0, Math.min(run.deck.length - REST_MINIMUM_DECK, REST_STASH_CAPACITY));
  const heal = restHealPercent(run, style);
  const art = inn ? <InnIllustration /> : <div className="rest-site-glade">
    <EncounterImage src={meadow} />
    <svg className="rest-site-campfire" viewBox="0 0 80 80" aria-hidden="true">
      <ellipse cx="41" cy="65" rx="32" ry="9" fill="#252126" stroke="#6c5954" strokeWidth="4" />
      <path d="m23 68 36-15m-3 15L22 54" fill="none" stroke="#4b221b" strokeWidth="9" strokeLinecap="round" />
      <path d="M40 59C19 59 18 40 28 27c0 8 3 10 6 13 1-18 8-23 12-34-1 16 15 23 15 39 0 9-9 14-21 14Z" fill="#ef713d" />
      <path d="M40 58c-9 0-11-10-5-18 0 5 3 7 5 7 4-6 6-13 7-17 7 10 12 28-7 28Z" fill="#ffca71" />
    </svg>
  </div>;
  const toggleCard = (index: number) => setSelected(previous => previous.includes(index)
    ? previous.filter(card => card !== index) : previous.length < capacity ? [...previous, index] : previous);
  return <EncounterScene title={outcome?.title ?? (inn ? 'Wayside Inn' : 'Campfire')} kicker="Rest site" art={art}
    description={outcome?.detail ?? (resume ? 'Choose one action before leaving.' : 'A last chance to prepare before the boss.')}
    result={!outcome && returned ? (returned === 1 ? '1 stashed card returned' : returned + ' stashed cards returned') : undefined}>
    {outcome ? (outcome.cardOffer ? <>
      <div className="encounter-reward-card"><CardView cardId={outcome.cardOffer} size="offer" isPreview /></div>
      <div className="encounter-card-actions">
        <EncounterChoice label="Take card" onClick={() => onAction({ type: 'restSite', choice: 'takeCard' })} />
        <EncounterChoice label="Skip" onClick={() => onAction({ type: 'restSite', choice: 'leaveCard' })} />
      </div>
    </> : <EncounterChoice label={resume ? 'Return to map' : 'Face boss'} autoFocus onClick={() => onAction({ type: 'restSite', choice: 'continue' })} />)
      : editing ? <div className="rest-site-stash">
        <strong>Stash {selected.length}/{REST_STASH_CAPACITY}</strong>
        <small>Returns at the next rest site. Keep at least {REST_MINIMUM_DECK} cards in your deck.</small>
        <ul aria-label="Cards available to stash">
          {run.deck.map((id, index) => {
            const chosen = selected.includes(index);
            const imbues = run.deckImbues?.[index]?.length ?? 0;
            return <li key={id + ':' + index}><button type="button" aria-pressed={chosen}
              disabled={!chosen && selected.length >= capacity} onClick={() => toggleCard(index)}>
              {getCard(id).name}{imbues > 0 && <small>{imbues} {imbues === 1 ? 'Imbue' : 'Imbues'}</small>}
            </button></li>;
          })}
        </ul>
        <div className="encounter-card-actions">
          <EncounterChoice label="Back" onClick={() => { setEditing(false); setSelected([]); }} />
          <EncounterChoice label="Confirm stash" disabled={!selected.length} onClick={() => onAction({ type: 'restSite', choice: 'stash', indices: selected })} />
        </div>
      </div> : <>
        <EncounterChoice label="Rest" detail={'Heal ' + heal + '% of max HP'} onClick={() => onAction({ type: 'restSite', choice: 'rest' })} />
        <EncounterChoice label="Explore" detail="Find an event or risk an ambush" onClick={() => onAction({ type: 'restSite', choice: 'explore' })} />
        <EncounterChoice label="Manage stash" detail={capacity ? 'Put aside up to ' + capacity + (capacity === 1 ? ' card' : ' cards')
          : 'Requires more than ' + REST_MINIMUM_DECK + ' cards'} disabled={!capacity} onClick={() => setEditing(true)} />
      </>}
  </EncounterScene>;
}
