import { SIN_QUEST_DRAFTS } from '../../../shared/game/sinQuests';
import { CardView } from './CardView';
import { EncounterChoice, EncounterScene } from './EncounterScene';
import { SinRoomArt } from './SinRoomArt';

const quest = SIN_QUEST_DRAFTS.envy[0];

/** Envy speaks without spelling out the hidden inventory requirement. */
export function EnvyQuestScene({ stage, onChoose }: {
  stage: 'offer' | 'turnIn' | 'reward';
  onChoose: (accept: boolean) => void;
}) {
  return <EncounterScene fullBleed title={quest.title} kicker="Envy"
    art={<SinRoomArt sin="envy" />}
    description={<p>{stage === 'offer' ? quest.offer : quest.turnIn}</p>}
    result={stage === 'reward' ? 'Green Hunger was added to your deck.' : undefined}>
    {stage === 'reward' ? <CardView cardId={quest.card} isPreview /> :
      <EncounterChoice label={stage === 'offer' ? 'Accept' : 'Take what he offers'} onClick={() => onChoose(true)} />}
    <EncounterChoice label="Continue" onClick={() => onChoose(false)} />
  </EncounterScene>;
}
