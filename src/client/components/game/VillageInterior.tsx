import inn from '../../assets/terrain/wayside-inn-backdrop.webp';
import benny from '../../assets/terrain/event-frostbound-benny.webp';
import hollowWatch from '../../assets/terrain/event-plates/hollow-watch.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import forge from '../../assets/terrain/dwarf-forge-hall.webp';
import shrine from '../../assets/terrain/monastery.webp';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import crypt from '../../assets/terrain/dungeon.webp';
import { eventIllustration } from './menu/eventIllustrations';
import { SpeechBubble } from '../ui/SpeechBubble';
import { Glyph } from '../ui/Glyph';
import { BENNY_GREETING, BENNY_TAKE_DETAIL, BENNY_LEAVE_DETAIL, BENNY_WELL_GREETING, BENNY_WELL_TAKE, HOLLOW_WATCH_GREETING, HOLLOW_WATCH_REVIVE_LABEL, HOLLOW_WATCH_TAKE_DETAIL, HOLLOW_WATCH_LEAVE_DETAIL } from '../../../shared/game/eventLibrary';
import { EncounterScene, EncounterImage, EncounterChoice, EncounterDialogue } from './EncounterScene';
import { getCard, type CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import { INN_ARRIVAL_FLAVOR } from '../../../shared/game/restSites';
import type { RoomEvent } from '../../../shared/game/conquestAreas';

/** Shared Wayside Inn backdrop for the village, rest site, and Events preview. */
export function InnIllustration() {
  return <ProgressiveImg src={inn} alt="" className="village-inn-interior" style={{ objectPosition: '31% center' }} />;
}

const rooms = [
  { heading:'Wayside Inn', atmosphere:INN_ARRIVAL_FLAVOR },
  { heading:'Blacksmith', atmosphere:'Embers glow in the forge. The hammer has gone quiet.', image:forge },
  { heading:'Village Shrine', atmosphere:'Candles gutter in the silence behind the altar.', image:shrine },
];

export function RoomEncounter({ building, event, card, onChoice, onContinue, sceneArt, mainPathCache }: {
  building?: number | undefined; sceneArt?: string | undefined; mainPathCache?: boolean; event: RoomEvent & {result?:string}; card?: CardId | undefined; onChoice?: ((take:boolean)=>void) | undefined; onContinue:()=>void;
}) {
  const wellBenny = event.scene === 'benny-in-the-well';
  const bennyChoice = event.scene === 'frostbound-benny' || wellBenny;
  const hollowWatchChoice = event.scene === 'hollow-watch';
  const place = building === undefined ? undefined : rooms[building];
  const hex = event.result === 'Found: Hex Box';
  const customArt = wellBenny ? eventIllustration('benny-in-the-well') ?? benny : bennyChoice ? benny : event.scene === 'hollow-watch' ? hollowWatch : sceneArt;
  const acceptedBenny = bennyChoice && !onChoice && event.fixedCard && event.result === 'Found: ' + getCard(event.fixedCard).name ? event.fixedCard : undefined;
  const bennyPrize = wellBenny ? acceptedBenny : undefined;
  const bennyUpdate = acceptedBenny ? wellBenny ? BENNY_WELL_RESULT : BENNY_FROSTBOUND_TAKE_RESULT : undefined;
  const dialogue = bennyUpdate ?? (wellBenny ? BENNY_WELL_GREETING : bennyChoice ? BENNY_GREETING : event.scene === 'hollow-watch' ? HOLLOW_WATCH_GREETING : undefined);
  const art = customArt ? <EncounterImage src={customArt}/> : place ? place.image ? <EncounterImage src={place.image} /> : <InnIllustration />
    : <><EncounterImage src={event.heal ? shrine : event.reward || hex ? crypt : ruins} />
        {(event.reward || hex) && <Glyph name={hex ? 'hexBox' : 'cards'} className="encounter-prop" />}</>;
  if (mainPathCache && event.reward) {
    const claimed = !onChoice && !!card;
    const brass = event.vaultKey ? ' Something brass catches the light beneath the lid.' : '';
    const left = event.result === 'Left behind.';
    return <EncounterScene title={event.title} kicker="Uncommon" art={art} fullBleed plainHeading choiceLayout="stack">
      <SpeechBubble className="encounter-cache-dialogue" aria-live="polite">
        {claimed ? 'The seal crumbles as you lift the card.' : left ? 'You press the lid shut. The gold goes dark.' : 'Gold leaf catches the light along the lid.'}{brass}
      </SpeechBubble>
      {claimed && card && <div className="encounter-reward-card" role="group" aria-label={getCard(card).name + ' acquired'}>
        <CardView cardId={card} size="offer" isPreview/>
      </div>}
      {onChoice ? <>
        <EncounterChoice label="Take card" detail="Break the seal." onClick={() => onChoice(true)} />
        <EncounterChoice label="Skip" detail="Leave the seal intact." onClick={() => onChoice(false)} />
      </> : <EncounterChoice label="Leave" detail="Return to the road." onClick={onContinue} autoFocus />}
    </EncounterScene>;
  }
  return <EncounterScene title={place?.heading ?? event.title} kicker={bennyChoice ? 'Rare' : hollowWatchChoice ? 'Epic' : place ? 'Village stop' : event.secret ? 'Secret encounter' : event.reward ? 'Card cache' : 'Encounter'}
    art={art} centerChoices={bennyChoice} offerCard={bennyChoice || hollowWatchChoice ? undefined : card} description={dialogue ? <EncounterDialogue text={dialogue}/> : <><p>{event.detail}</p>{event.vaultKey && <strong className="text-accent">Vault Key acquired</strong>}{place && event.title !== place.heading && <p>{event.title}</p>}</>} result={bennyChoice || (hollowWatchChoice && onChoice) ? undefined : event.result?.startsWith('Found: ') ? <strong className="encounter-found">FOUND</strong> : event.result}>
    {bennyPrize && <BennyWellReward card={bennyPrize}/>}
    {onChoice ? bennyChoice || hollowWatchChoice ? <>
      <EncounterChoice actionCue={wellBenny ? 'bucket' : undefined} label={wellBenny ? BENNY_WELL_TAKE.label : bennyChoice ? 'Take Benny' : HOLLOW_WATCH_REVIVE_LABEL} detail={wellBenny ? BENNY_WELL_TAKE.detail : bennyChoice ? BENNY_TAKE_DETAIL : HOLLOW_WATCH_TAKE_DETAIL} onClick={() => onChoice(true)} />
      <EncounterChoice label="Leave" detail={bennyChoice ? BENNY_LEAVE_DETAIL : HOLLOW_WATCH_LEAVE_DETAIL} onClick={() => onChoice(false)} />
    </> : <div className="encounter-card-actions">
      <EncounterChoice label="Take card" detail="Reach into the hiding place." onClick={() => onChoice(true)} />
      <EncounterChoice label="Skip" detail="Leave it undisturbed." onClick={() => onChoice(false)} />
    </div> : <EncounterChoice autoFocus label={bennyPrize ? 'Leave' : 'Continue'} detail={bennyPrize ? 'Leave the well behind.' : 'Make your way back.'} onClick={onContinue} />}
  </EncounterScene>;
}

export const BENNY_WELL_RESULT = 'Benny clambers over the rim, dripping.';
export const BENNY_FROSTBOUND_TAKE_RESULT = 'Benny pads along in your footsteps.';
export const BENNY_FROSTBOUND_LEAVE_RESULT = 'Benny pulls his hand back into the snow.';
export function BennyWellReward({ card }: { card: CardId }) {
  return <div className="encounter-reward-card" role="group" aria-label={getCard(card).name + ' acquired'}>
    <CardView cardId={card} size="offer" isPreview/>
  </div>;
}
