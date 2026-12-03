import { useLayoutEffect, useRef, useState } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { makeSecretSite } from '../../../../shared/game/secretEncounters';
import { SIN_QUEST_DRAFTS } from '../../../../shared/game/sinQuests';
import { CardView } from '../CardView';
import { EncounterChoice, EncounterImage, EncounterScene } from '../EncounterScene';
import { SandboxView, type AtlasTrainingVisit } from '../SandboxView';
import { SinRoomArt } from '../SinRoomArt';
import fallenCity from '../../../assets/terrain/fallen-city.webp';

const SECRET_SITE = makeSecretSite(8, true);
const WRATH_VISIT: AtlasTrainingVisit = {
  name: SECRET_SITE?.name ?? 'The Seventh Seal',
  map: SECRET_SITE?.map ?? 'Fallen City',
  heroes: [SECRET_SITE?.secretBoss ?? 'previousLordOfWrath'],
  bossArena: true,
};

type QuestStep = 'locked' | 'offer' | 'objective' | 'reward';
type QuestIndex = 0 | 1;
type Stage = { kind: 'quest'; index: QuestIndex; step: QuestStep } | { kind: 'invitation' } | { kind: 'fight' };
const FIRST_STAGE: Stage = { kind: 'quest', index: 0, step: 'locked' };

/** Event Library rehearsal. It never records Story quest progress, clears, or rewards. */
export function WrathQuestPreview({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<Stage>(FIRST_STAGE);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);

  const quest = stage.kind === 'quest' ? SIN_QUEST_DRAFTS.wrath[stage.index] : undefined;
  const advanceQuest = () => {
    if (stage.kind !== 'quest') return;
    const { index, step } = stage;
    switch (step) {
      case 'locked': setStage({ ...stage, step: 'offer' }); break;
      case 'offer': setStage({ ...stage, step: 'objective' }); break;
      case 'objective': setStage({ ...stage, step: 'reward' }); break;
      case 'reward': setStage(index === 0 ? { kind: 'quest', index: 1, step: 'locked' } : { kind: 'invitation' }); break;
    }
  };

  return <dialog ref={dialog} className="dev-event-preview" data-event-art={stage.kind === 'quest' ? 'sin-wrath' : undefined}
    aria-label="Previous Lord of Wrath event preview" onCancel={event => {
      event.preventDefault();
      if (stage.kind !== 'fight') onClose();
    }}>
    {stage.kind === 'fight' ? <SandboxView atlasVisit={WRATH_VISIT} onExit={() => setStage({ kind: 'invitation' })} /> : <>
      <div className="dev-event-review-bar">
        <button type="button" onClick={onClose} autoFocus>Back to events</button>
        <span>Dev preview · No run changes</span>
        {stage !== FIRST_STAGE && <button type="button" onClick={() => setStage(FIRST_STAGE)}>Reset preview</button>}
      </div>
      {stage.kind === 'quest' && quest && <EncounterScene title={quest.title} kicker="Previous Lord of Wrath · Legendary event"
        art={<SinRoomArt sin="wrath" />}
        description={<>
          <p>{stage.step === 'locked' ? quest.trigger
            : stage.step === 'offer' ? '“' + quest.offer + '”'
            : stage.step === 'objective' ? quest.objective : '“' + quest.turnIn + '”'}</p>
          {stage.step === 'reward' && <p>Turn in at the next Shop to claim {getCard(quest.card).name}.</p>}
        </>}>
        {stage.step === 'reward' && <div className="encounter-reward-card"><CardView cardId={quest.card} size="offer" isPreview /></div>}
        <EncounterChoice label={stage.step === 'locked' ? 'Simulate qualifying Inn or Shop visit'
          : stage.step === 'offer' ? 'Accept quest'
            : stage.step === 'objective' ? 'Simulate completing the objective'
              : 'Claim ' + getCard(quest.card).name}
          onClick={advanceQuest} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
      {stage.kind === 'invitation' && <EncounterScene title={WRATH_VISIT.name} kicker="Legendary · Triggered encounter"
        art={<EncounterImage src={fallenCity} />}
        description={<p>The claim from Ashes to Ashes completes the quest line. The Previous Lord of Wrath now awaits at the World Summit.</p>}
        result="The Legendary Wrath event was triggered by claiming the quest reward.">
        <EncounterChoice label="Enter the secret boss fight" detail="Face the Previous Lord of Wrath in an isolated practice battle."
          onClick={() => setStage({ kind: 'fight' })} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
    </>}
  </dialog>;
}
