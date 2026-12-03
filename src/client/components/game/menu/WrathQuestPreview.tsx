import { useLayoutEffect, useRef, useState } from 'react';
import { getCard } from '../../../../shared/game/cards';
import { makeSecretSite } from '../../../../shared/game/secretEncounters';
import { SIN_QUEST_DRAFTS } from '../../../../shared/game/sinQuests';
import { WRATH_DIALOGUE } from '../../../../shared/game/wrathDialogue';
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
type Stage = { kind: 'quest'; step: QuestStep } | { kind: 'key' | 'gate' | 'challenge' | 'fight' | 'prize' };
const FIRST_STAGE: Stage = { kind: 'quest', step: 'locked' };
const [redTrail, ashesToAshes] = SIN_QUEST_DRAFTS.wrath;

/** Event Library rehearsal. It never records Story quest progress, clears, or rewards. */
export function WrathQuestPreview({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<Stage>(FIRST_STAGE);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);

  const advanceQuest = () => {
    if (stage.kind !== 'quest') return;
    switch (stage.step) {
      case 'locked': setStage({ ...stage, step: 'offer' }); break;
      case 'offer': setStage({ ...stage, step: 'objective' }); break;
      case 'objective': setStage({ ...stage, step: 'reward' }); break;
      case 'reward': setStage({ kind: 'key' }); break;
    }
  };

  return <dialog ref={dialog} className="dev-event-preview" data-event-art={stage.kind === 'quest' ? 'sin-wrath' : undefined}
    aria-label="Previous Lord of Wrath event preview" onCancel={event => {
      event.preventDefault();
      if (stage.kind !== 'fight') onClose();
    }}>
    {stage.kind === 'fight' ? <SandboxView atlasVisit={WRATH_VISIT} onExit={() => setStage({ kind: 'gate' })}
      onVisitCleared={() => setStage({ kind: 'prize' })} /> : <>
      <div className="dev-event-review-bar">
        <button type="button" onClick={onClose} autoFocus>Back to events</button>
        <span>Dev preview · No run changes</span>
        {stage !== FIRST_STAGE && <button type="button" onClick={() => setStage(FIRST_STAGE)}>Reset preview</button>}
      </div>
      {stage.kind === 'quest' && <EncounterScene title={redTrail.title} kicker="Previous Lord of Wrath · Legendary event"
        art={<SinRoomArt sin="wrath" />}
        description={<>
          <p>{stage.step === 'locked' ? WRATH_DIALOGUE.omen
            : stage.step === 'offer' ? '“' + redTrail.offer + '”'
            : stage.step === 'objective' ? '“' + WRATH_DIALOGUE.trial + '”' : '“' + redTrail.turnIn + '”'}</p>
        </>}>
        {stage.step === 'reward' && <div className="encounter-reward-card"><CardView cardId={redTrail.card} size="offer" isPreview /></div>}
        <EncounterChoice label={stage.step === 'locked' ? 'Simulate qualifying Inn or Shop visit'
          : stage.step === 'offer' ? 'Accept quest'
            : stage.step === 'objective' ? 'Simulate completing the objective'
              : 'Claim ' + getCard(redTrail.card).name}
          onClick={advanceQuest} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
      {stage.kind === 'key' && <EncounterScene title={redTrail.title} kicker="Quest complete"
        art={<SinRoomArt sin="wrath" />}
        description={<p>“{WRATH_DIALOGUE.key}”</p>}
        result={getCard(redTrail.card).name + ' and an unmarked key received in preview.'}>
        <EncounterChoice label="Continue to the World Summit" onClick={() => setStage({ kind: 'gate' })} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
      {stage.kind === 'gate' && <EncounterScene title={WRATH_VISIT.name} kicker="Legendary · Triggered encounter"
        art={<EncounterImage src={fallenCity} />}
        description={<p>{WRATH_DIALOGUE.gate}</p>}>
        <EncounterChoice label="Try the key" onClick={() => setStage({ kind: 'challenge' })} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
      {stage.kind === 'challenge' && <EncounterScene title={ashesToAshes.title} kicker="Previous Lord of Wrath"
        art={<SinRoomArt sin="wrath" />}
        description={<p>“{ashesToAshes.offer}”</p>}>
        <EncounterChoice label="Accept the challenge" onClick={() => setStage({ kind: 'fight' })} />
        <EncounterChoice label="Leave" onClick={onClose} />
      </EncounterScene>}
      {stage.kind === 'prize' && <EncounterScene title={ashesToAshes.title} kicker="Victory"
        art={<EncounterImage src={fallenCity} />}
        description={<p>“{ashesToAshes.turnIn}”</p>}
        result={getCard(ashesToAshes.card).name + ' earned in preview.'}>
        <div className="encounter-reward-card"><CardView cardId={ashesToAshes.card} size="offer" isPreview /></div>
        <EncounterChoice label="Continue" onClick={onClose} />
      </EncounterScene>}
    </>}
  </dialog>;
}
