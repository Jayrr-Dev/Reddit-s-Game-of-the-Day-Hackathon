import { FoundReward } from './FoundReward';
import { equipmentValue } from '../../../shared/game/equipmentCatalog';
import { useEffect, useState } from 'react';
import { playSound } from '../../lib/gameAudio';
import { INN_DRINK_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { BOSS_REST_LABEL } from '../../../shared/game/mapVisits';
import { regionIndexOf } from '../../../shared/game/kingdom';
import { campfireStashEndsVisit, type RunAction, type RunState } from '../../../shared/game/run';
import { CAMPFIRE_EXPLORE_FLAVOR, CAMPFIRE_FLAVOR, INN_ARRIVAL_FLAVOR, INN_RESTED_FLAVOR, INN_OPTION_DETAILS, restHealPercent, restStashDeckFloor, restStashCapacity } from '../../../shared/game/restSites';
import { CampfireIllustration } from './CampfireIllustration';
import { BossRespiteIllustration } from './BossRespiteIllustration';
import { upcomingRespiteBoss } from './upcomingRespiteBoss';
import { EncounterChoice, EncounterDialogue, EncounterScene } from './EncounterScene';
import { useCampfireAudio, useWaysideInnAudio } from '../../lib/mapAudio';
import { InnIllustration } from './VillageInterior';
import { EventGainOverlay } from './EventGainOverlay';
import { RestStashDialog } from './RestStashDialog';
import { RestSiteChoiceIcon } from './RestSiteChoiceIcon';
import './restSite.css';

type RestSiteProps = { run: RunState; onAction: (action: RunAction) => void };

/** The map pause before a boss, at a roadside campfire, or at the Wayside Inn. */
export function RestSite({ run, onAction }: RestSiteProps) {
  const [editing, setEditing] = useState(false);
  const [restStartHp, setRestStartHp] = useState<number>();
  const { area, phase } = run;
  const atRestSite = Boolean(area && phase.kind === 'rest-site');
  useWaysideInnAudio(atRestSite && phase.kind === 'rest-site' && phase.style === 'inn');
  const atCampfire = atRestSite && phase.kind === 'rest-site' && phase.style === 'campfire';
  useCampfireAudio(atCampfire);
  useEffect(() => {
    if (atCampfire) playSound('campfireArrival', 1, .74);
  }, [atCampfire]);
  if (!area || phase.kind !== 'rest-site') return null;
  const { outcome, style, resume, returned } = phase;
  const inn = style === 'inn';
  const innRested = inn && outcome?.title === 'Rested';
  const acceptedStashQuest = inn && outcome?.title === 'Quest accepted' && outcome.detail === 'A Place to Rest';
  const deckFloor = restStashDeckFloor(run);
  const stashLimit = restStashCapacity(run);
  const capacity = Math.max(0, Math.min(run.deck.length - deckFloor, stashLimit));
  const heal = Math.floor(restHealPercent(run, style) * (100 - equipmentValue(run.character.equipment, 'healingReductionPercent')) / 100);
  // The pause before a boss opens with the boss wave split off; it is a Respite, not a roadside campfire.
  const campTitle = area.separateBossWave ? BOSS_REST_LABEL : 'Campfire';
  const boss = upcomingRespiteBoss(run);
  const art = inn ? <InnIllustration /> : boss ? <BossRespiteIllustration run={run} boss={boss} />
    : <CampfireIllustration regionIndex={regionIndexOf(run.stop)} />;
  const healed = outcome?.title === 'Rested' && restStartHp !== undefined ? Math.max(0, run.hp - restStartHp) : 0;
  return <><EncounterScene title={innRested ? 'Wayside Inn' : outcome?.title ?? (inn ? 'Wayside Inn' : campTitle)} kicker="" plainHeading={!inn} art={art} offerCard={outcome?.cardOffer} reward={outcome?.found && <FoundReward found={outcome.found} />} {...(!outcome && { choiceLayout: 'stack' as const })}
    description={acceptedStashQuest ? <EncounterDialogue text="I’ll keep the chest empty till you come back."/> : innRested ? INN_RESTED_FLAVOR : (outcome?.title === 'Rested' ? 'The fire has done its work.' : outcome?.detail) ?? (inn ? INN_ARRIVAL_FLAVOR : CAMPFIRE_FLAVOR)}
    result={!outcome && returned ? (returned === 1 ? '1 stashed card returned' : returned + ' stashed cards returned') : undefined}>
    {outcome ? (outcome.cardOffer ? <div className="encounter-card-actions">
        <EncounterChoice label="Take it" detail="Lift it from the ashes." onClick={() => onAction({ type: 'restSite', choice: 'takeCard' })} />
        <EncounterChoice label="Leave it" detail="Leave it where it lies." onClick={() => onAction({ type: 'restSite', choice: 'leaveCard' })} />
    </div> : outcome.equipmentOffer ? <div className="encounter-card-actions">
        <EncounterChoice label="Take it" detail="It's yours now." onClick={() => onAction({ type: 'restSite', choice: 'takeItem' })} />
        <EncounterChoice label="Leave it" detail="Leave it where it lies." onClick={() => onAction({ type: 'restSite', choice: 'leaveItem' })} />
    </div> : <EncounterChoice label={innRested ? 'Leave' : resume ? 'Return to map' : 'Face boss'} detail={innRested ? 'Leave the hearth behind.' : resume ? 'Step back into the night.' : 'Rise and face what waits.'} autoFocus onClick={() => onAction({ type: 'restSite', choice: 'continue' })} />)
      : <>
        <EncounterChoice label="Rest" icon={<RestSiteChoiceIcon choice="rest" />} detail={'Heal ' + heal + '% of max HP'} onClick={() => { setRestStartHp(run.hp); onAction({ type: 'restSite', choice: 'rest' }); }} />
        <EncounterChoice label="Explore" actionCue={inn ? "explore" : "campExplore"} icon={<RestSiteChoiceIcon choice="explore" />} detail={inn ? INN_OPTION_DETAILS.explore : CAMPFIRE_EXPLORE_FLAVOR} onClick={() => onAction({ type: 'restSite', choice: 'explore', curatedEvents:true })} />
        {inn && (run.conquestVersion ?? 0) >= INN_DRINK_CONQUEST_VERSION &&
          <EncounterChoice label="Drink" actionCue="drink" detail={INN_OPTION_DETAILS.drink} onClick={() => onAction({ type: 'restSite', choice: 'drink' })}/>}
        <EncounterChoice label="Manage stash" actionCue="stash" icon={<RestSiteChoiceIcon choice="stash" />} detail={capacity ? inn ? INN_OPTION_DETAILS.stash : 'Put aside up to ' + capacity + (capacity === 1 ? ' card' : ' cards')
          : 'Keep at least ' + deckFloor + (deckFloor === 1 ? ' card in your deck' : ' cards in your deck')} disabled={!capacity} onClick={() => setEditing(true)} />
      </>}
  </EncounterScene>
  {healed > 0 && <EventGainOverlay kind="heal" amount={healed}/>}
  {editing && !outcome && <RestStashDialog deck={run.deck} capacity={capacity} endsVisit={inn || campfireStashEndsVisit(run)} leaveSite={inn ? "inn" : "campfire"} {...(run.deckImbues && { imbues: run.deckImbues })}
    onCancel={() => setEditing(false)} onConfirm={indices => {
      setEditing(false);
      onAction({ type: 'restSite', choice: 'stash', indices, ...(inn ? { finishVisit: true as const } : {}) });
    }}/>}
  </>;
}
