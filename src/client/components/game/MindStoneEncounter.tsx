import { useEffect, useState } from 'react';
import { AZRAELS_REMEMBRANCE, equipmentItem } from '../../../shared/game/equipmentCatalog';
import { MIND_STONE_CHOICES, MIND_STONE_INTRO, MIND_STONE_RESULTS, MIND_STONE_TITLE, type MindStoneChoice } from '../../../shared/game/mindStone';
import { eventIllustration } from './menu/eventIllustrations';
import { playAcquisitionSound } from '../../lib/acquisitionAudio';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { JewelryInfo } from './JewelryInfo';
import './mindStone.css';

export function MindStoneEncounter({ hasIronRing, choice, onChoice, onContinue }: {
  hasIronRing: boolean; choice?: MindStoneChoice | undefined; onChoice: (choice: MindStoneChoice) => void; onContinue: () => void;
}) {
  const image = eventIllustration('mind-stone');
  const ring = equipmentItem(AZRAELS_REMEMBRANCE)!;
  return <div className="mind-stone">
    <EncounterScene title={MIND_STONE_TITLE} kicker="Legendary" fullBleed choiceLayout="stack" centerChoices
      art={image && <EncounterImage src={image}/>}
      narration={choice ? MIND_STONE_RESULTS[choice] : MIND_STONE_INTRO}
      result={choice === 'remember' ? <JewelryInfo id={ring.id} name={ring.name} slot={ring.slot} flavor={'flavor' in ring ? ring.flavor : undefined}/> : undefined}>
      {choice ? <EncounterChoice label="Continue" onClick={onContinue}/> : MIND_STONE_CHOICES
        .filter(option => option.id !== 'remember' || hasIronRing)
        .map(option => <EncounterChoice key={option.id} label={option.label} detail={option.flavor} onClick={() => onChoice(option.id)}/>)}
    </EncounterScene>
  </div>;
}

export function MindStonePreview({ hasIronRing, onContinue }: { hasIronRing: boolean; onContinue: () => void }) {
  const [choice, setChoice] = useState<MindStoneChoice>();
  useEffect(() => {
    if (choice === 'remember') playAcquisitionSound('Legendary');
  }, [choice]);
  return <MindStoneEncounter hasIronRing={hasIronRing} choice={choice} onChoice={setChoice} onContinue={onContinue}/>;
}
