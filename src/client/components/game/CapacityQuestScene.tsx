import { getItem } from '../../../shared/game/items';
import type { capacityQuestVisit } from '../../../shared/game/capacityQuests';
import { SHRINE_BLESSED_FIGHTS, SHRINE_DAMAGE_BONUS, SHRINE_EXPLORE_FLAVOR } from '../../../shared/game/shrineBlessing';
import { eventIllustration } from './menu/eventIllustrations';
import chapelArt from '../../assets/terrain/cathedral-nave.webp';
import { InnIllustration } from './VillageInterior';
import { EncounterChoice, EncounterDialogue, EncounterImage, EncounterScene } from './EncounterScene';
import { WorldItemArt } from './WorldItemArt';

const TURN_IN_DIALOGUE = {
  stash: "Not everything you burn is a loss. Here. You'll find a use for it.",
  backpack: "That's good iron. Here, take this. Those seams will hold.",
  carry: "I heard the portraits whispering your name. I thought I ought to make room.",
} as const;

export function CapacityQuestScene({ quest, onChoose }: {
  quest: NonNullable<ReturnType<typeof capacityQuestVisit>>;
  onChoose: (take: boolean) => void;
}) {
  const done = quest.stage === 'turnIn';
  const art = eventIllustration(quest.host.art);
  return <EncounterScene title={quest.title} kicker={quest.host.name}
    art={art ? <EncounterImage src={art} /> : quest.place === 'inn' ? <InnIllustration /> : <EncounterImage src={chapelArt} />}
    description={<EncounterDialogue text={done ? TURN_IN_DIALOGUE[quest.item.upgrade] : quest.line} />}>
    {done && <div className="encounter-reward-card"><WorldItemArt item={getItem(quest.item.id)} className="size-24" /></div>}
    <EncounterChoice label={done ? 'Claim ' + quest.item.name : 'Accept quest'} detail={done ? 'Take what the keeper has set aside.' : quest.objective}
      onClick={() => onChoose(true)} />
    <EncounterChoice label="Not now" detail="Let the keeper finish their work." onClick={() => onChoose(false)} />
  </EncounterScene>;
}

export function ShrineVisitScene({ onChoose, onContinue }: { onChoose: (choice: 'explore' | 'bless') => void; onContinue?: () => void }) {
  if (onContinue) return <EncounterScene title="The Shrine" art={<EncounterImage src={chapelArt} />}
    narration="The flame leans toward you. Its heat follows your hand."
    result={<span className="encounter-readout-damage">+{SHRINE_DAMAGE_BONUS}% Damage for {SHRINE_BLESSED_FIGHTS} fights</span>}>
    <EncounterChoice label="Continue" detail="Leave the candles burning." onClick={onContinue} autoFocus />
  </EncounterScene>;
  return <EncounterScene title="The Shrine" art={<EncounterImage src={chapelArt} />}
    description={<p>One lamp still burns. Behind it, the passage disappears into shadow.</p>}>
    <EncounterChoice label="Explore" detail={SHRINE_EXPLORE_FLAVOR} onClick={() => onChoose('explore')} />
    <EncounterChoice label="Take the blessing" detail={'+' + SHRINE_DAMAGE_BONUS + '% damage for the next ' + SHRINE_BLESSED_FIGHTS + ' fights.'}
      onClick={() => onChoose('bless')} />
  </EncounterScene>;
}
