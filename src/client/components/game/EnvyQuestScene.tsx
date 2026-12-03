import { SIN_QUEST_DRAFTS } from '../../../shared/game/sinQuests';
import { EncounterChoice, EncounterDialogue, EncounterScene } from './EncounterScene';
import { SinRoomArt } from './SinRoomArt';

const quest = SIN_QUEST_DRAFTS.envy[0];

/** Envy speaks without spelling out the hidden inventory requirement. */
export function EnvyQuestScene({ stage, onChoose }: {
  stage: 'offer' | 'turnIn' | 'reward';
  onChoose: (accept: boolean) => void;
}) {
  return <EncounterScene fullBleed title={quest.title} kicker="Envy"
    art={<SinRoomArt sin="envy" />} offerCard={stage === 'reward' ? quest.card : undefined}
    description={<EncounterDialogue text={stage === 'offer' ? quest.offer : quest.turnIn} />}
    result={stage === 'reward' ? 'Green Hunger was added to your deck.' : undefined}>
    {stage !== 'reward' &&
      <EncounterChoice questAccept={stage === 'offer'} label={stage === 'offer' ? 'Accept' : 'Take what he offers'} detail={stage === 'offer' ? 'Give him your word.' : 'Take it before he changes his mind.'} onClick={() => onChoose(true)} />}
    <EncounterChoice label="Continue" detail="Leave him to count his treasures." onClick={() => onChoose(false)} />
  </EncounterScene>;
}
