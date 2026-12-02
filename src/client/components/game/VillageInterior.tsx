import inn from '../../assets/terrain/wayside-inn-interior.webp';
import benny from '../../assets/terrain/event-frostbound-benny.webp';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import forge from '../../assets/terrain/dwarf-forge-hall.webp';
import shrine from '../../assets/terrain/monastery.webp';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import crypt from '../../assets/terrain/dungeon.webp';
import { Glyph } from '../ui/Glyph';
import { EncounterScene, EncounterImage, EncounterChoice } from './EncounterScene';
import type { CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import type { RoomEvent } from '../../../shared/game/conquestAreas';

/** Shared Wayside Inn backdrop for the village, rest site, and Events preview. */
export function InnIllustration() {
  return <ProgressiveImg src={inn} alt="" className="village-inn-interior" style={{ objectPosition: '31% center' }} />;
}

const rooms = [
  { heading:'Wayside Inn', atmosphere:'A fire still burns behind the empty tables.' },
  { heading:'Blacksmith', atmosphere:'Embers glow in the forge. The hammer has gone quiet.', image:forge },
  { heading:'Village Shrine', atmosphere:'Candles gutter in the silence behind the altar.', image:shrine },
];

export function RoomEncounter({ building, event, card, onChoice, onContinue, sceneArt }: {
  building?: number | undefined; sceneArt?: string | undefined; event: RoomEvent & {result?:string}; card?: CardId | undefined; onChoice?: ((take:boolean)=>void) | undefined; onContinue:()=>void;
}) {
  const place = building === undefined ? undefined : rooms[building];
  const hex = event.result === 'Found: Hex Box';
  const customArt = event.scene === 'frostbound-benny' ? benny : sceneArt;
  const art = customArt ? <EncounterImage src={customArt}/> : place ? place.image ? <EncounterImage src={place.image} /> : <InnIllustration />
    : <><EncounterImage src={event.heal ? shrine : event.reward || hex ? crypt : ruins} />
        {(event.reward || hex) && <Glyph name={hex ? 'hexBox' : 'cards'} className="encounter-prop" />}</>;
  return <EncounterScene title={place?.heading ?? event.title} kicker={place ? 'Village stop' : event.secret ? 'Secret encounter' : event.reward ? 'Card cache' : 'Encounter'}
    art={art} description={<><p>{event.detail}</p>{event.vaultKey && <strong className="text-accent">Vault Key acquired</strong>}{place && event.title !== place.heading && <p>{event.title}</p>}</>} result={event.result?.startsWith('Found: ') ? <strong className="encounter-found">FOUND</strong> : event.result}>
    {card && <div className="encounter-reward-card" aria-label="Card found"><CardView cardId={card} size="offer" isPreview /></div>}
    {onChoice ? <div className="encounter-card-actions">
      <EncounterChoice label={event.fixedCard === 'iceBenny' ? 'Take Benny' : 'Take card'} onClick={() => onChoice(true)} />
      <EncounterChoice label="Skip" onClick={() => onChoice(false)} />
    </div> : <EncounterChoice autoFocus label="Continue" onClick={onContinue} />}
  </EncounterScene>;
}
