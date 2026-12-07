// --- DAILY REST SITE ---
// Rest at a Daily Run Respite opens the Story campfire: heal by the campfire
// rule and stash cards until the next Respite. Each can be done once.
import { useEffect, useState } from 'react';
import { activeCopies } from '../../../shared/game/borrowedPowers';
import { equipmentValue } from '../../../shared/game/equipmentCatalog';
import { CAMPFIRE_FLAVOR, restHealPercent } from '../../../shared/game/restSites';
import { dailyStashLimits, type DailyRestScene, type RunAction, type RunState } from '../../../shared/game/run';
import type { CombatState } from '../../../shared/game/types';
import { playSound } from '../../lib/gameAudio';
import { useCampfireAudio } from '../../lib/mapAudio';
import { CampfireIllustration } from './CampfireIllustration';
import { EncounterChoice, EncounterScene } from './EncounterScene';
import { EventGainOverlay } from './EventGainOverlay';
import { RestSiteChoiceIcon } from './RestSiteChoiceIcon';
import { RestStashDialog } from './RestStashDialog';
import './restSite.css';

type DailyRestSiteProps = { run: RunState; combat: CombatState; scene: DailyRestScene; onAction: (action: RunAction) => void };

/** The campfire screen; the stash dialog lists only cards still in the fight and sends their deck copies. */
export function DailyRestSite({ run, combat, scene, onAction }: DailyRestSiteProps) {
  const [editing, setEditing] = useState(false);
  useCampfireAudio(true);
  useEffect(() => { playSound('campfireArrival', 1, .74); }, []);
  const live = activeCopies(combat);
  const { capacity, floor } = dailyStashLimits(run, combat);
  const heal = Math.floor(restHealPercent(run, 'campfire') * (100 - equipmentValue(run.character.equipment, 'healingReductionPercent')) / 100);
  const gifts = combat.copies?.gifts ?? {};
  const imbues = Object.fromEntries(live.flatMap((copy, index) => gifts[copy] ? [[index, gifts[copy]]] : []));
  const rested = scene.healed !== undefined;
  const stashed = scene.stashed !== undefined;
  const stashDetail = stashed ? 'Stashed ' + scene.stashed + ' until the next Respite.'
    : capacity ? 'Put aside up to ' + capacity + (capacity === 1 ? ' card' : ' cards') + ' until the next Respite.'
    : 'Keep at least ' + floor + ' cards in the fight.';
  return <>
    <EncounterScene title="Campfire" kicker="" plainHeading art={<CampfireIllustration />} choiceLayout="stack" description={CAMPFIRE_FLAVOR}>
      <EncounterChoice label="Rest" icon={<RestSiteChoiceIcon choice="rest" />} disabled={rested}
        detail={rested ? 'Recovered ' + scene.healed + ' HP.' : 'Heal ' + heal + '% of max HP'} onClick={() => onAction({ type: 'restSite', choice: 'rest' })} />
      <EncounterChoice label="Manage stash" actionCue="stash" icon={<RestSiteChoiceIcon choice="stash" />} detail={stashDetail}
        disabled={stashed || !capacity} onClick={() => setEditing(true)} />
      <EncounterChoice label="Return to the fight" detail="Rise and face the next waves." onClick={() => onAction({ type: 'restSite', choice: 'continue' })} />
    </EncounterScene>
    {!!scene.healed && <EventGainOverlay kind="heal" amount={scene.healed} />}
    {editing && <RestStashDialog deck={live.map(copy => run.deck[copy]!)} imbues={imbues} capacity={capacity}
      onCancel={() => setEditing(false)} onConfirm={indices => {
        setEditing(false);
        onAction({ type: 'restSite', choice: 'stash', indices: indices.flatMap(index => live[index] ?? []) });
      }} />}
  </>;
}
