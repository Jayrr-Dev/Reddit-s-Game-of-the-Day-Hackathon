import { getItem } from '../../../shared/game/items';
import type { capacityQuestVisit } from '../../../shared/game/capacityQuests';
import { SHRINE_BLESSED_FIGHTS, SHRINE_DAMAGE_BONUS } from '../../../shared/game/shrineBlessing';
import chapelArt from '../../assets/terrain/cathedral-nave.webp';
import { InnIllustration } from './VillageInterior';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { WorldItemArt } from './WorldItemArt';

export function CapacityQuestScene({ quest, onChoose }: {
  quest: NonNullable<ReturnType<typeof capacityQuestVisit>>;
  onChoose: (take: boolean) => void;
}) {
  const done = quest.stage === 'turnIn';
  return <EncounterScene title={quest.title} kicker="Quest Event"
    art={quest.place === 'inn' ? <InnIllustration /> : <EncounterImage src={chapelArt} />}
    description={<p>{done ? 'The keeper recognizes you and sets a parcel on the table.' : quest.line}</p>}>
    {done && <div className="encounter-reward-card"><WorldItemArt item={getItem(quest.item.id)} className="size-24" /></div>}
    <EncounterChoice label={done ? 'Claim ' + quest.item.name : 'Accept quest'} detail={done ? quest.item.description : 'Win a battle, then visit an inn or chapel.'}
      onClick={() => onChoose(true)} />
    <EncounterChoice label="Not now" onClick={() => onChoose(false)} />
  </EncounterScene>;
}

export function ShrineVisitScene({ onChoose }: { onChoose: (choice: 'explore' | 'bless') => void }) {
  return <EncounterScene title="The Shrine" art={<EncounterImage src={chapelArt} />}
    description={<p>One lamp still burns. Behind it, the passage disappears into shadow.</p>}>
    <EncounterChoice label="Explore" onClick={() => onChoose('explore')} />
    <EncounterChoice label="Take the blessing" detail={'+' + SHRINE_DAMAGE_BONUS + '% damage for the next ' + SHRINE_BLESSED_FIGHTS + ' fights.'}
      onClick={() => onChoose('bless')} />
  </EncounterScene>;
}
