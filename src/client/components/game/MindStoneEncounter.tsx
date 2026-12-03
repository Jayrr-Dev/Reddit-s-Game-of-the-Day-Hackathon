import { useEffect, useState } from 'react';
import { AZRAELS_REMEMBRANCE, equipmentItem } from '../../../shared/game/equipmentCatalog';
import { MIND_STONE_CHOICES, MIND_STONE_INTRO, MIND_STONE_RESULTS, MIND_STONE_TITLE, type MindStoneChoice } from '../../../shared/game/mindStone';
import { bossArenaOf } from '../../content/bossArenas';
import { playAcquisitionSound } from '../../lib/acquisitionAudio';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { JewelryInfo } from './JewelryInfo';
import './mindStone.css';

export function MindStoneEncounter({ hasIronRing, choice, onChoice, onContinue }: {
  hasIronRing: boolean; choice?: MindStoneChoice | undefined; onChoice: (choice: MindStoneChoice) => void; onContinue: () => void;
}) {
  const image = bossArenaOf(['archangelMikhael'])?.image;
  const ring = equipmentItem(AZRAELS_REMEMBRANCE)!;
  return <div className="mind-stone">
    <EncounterScene title={MIND_STONE_TITLE} kicker="Legendary" fullBleed choiceLayout="stack" centerChoices
      art={<>{image && <EncounterImage src={image}/>}<div className="mind-stone-art" aria-hidden="true">
        <svg viewBox="0 0 180 190" fill="none">
          <path d="m39 163 22-22 52-6 32 14 9 19-24 10-76-2z" fill="#242032" stroke="#493c53" strokeWidth="2"/>
          <path d="m60 130-9-46 20-58 32-13 25 31 1 47-22 42-31 17z" fill="#3f3766" stroke="#b8a2ed" strokeWidth="2"/>
          <path d="m51 84 33-17 19-54-32 13zm33-17 45 24-1-47-25-31zm0 0-8 83 31-17 22-42z" fill="#665094"/>
          <path d="m71 26 13 41 16 8 7 58m-23-66-33 17m49-9 28-31" stroke="#d8c3ff" strokeWidth="2" strokeLinejoin="round"/>
          <path d="m84 67 16 8-11 15-13-9z" fill="#e6dafb"/>
        </svg>
      </div></>}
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
