import forge from '../../assets/terrain/dwarf-forge-hall.webp';
import shrine from '../../assets/terrain/monastery.webp';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import crypt from '../../assets/terrain/dungeon.webp';
import { Glyph } from '../ui/Glyph';
import { EncounterScene, EncounterImage, EncounterChoice } from './EncounterScene';
import type { CardId } from '../../../shared/game/cards';
import { CardView } from './CardView';
import type { RoomEvent } from '../../../shared/game/conquestAreas';

export function InnIllustration() {
  return <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="village-inn-interior">
    <defs><radialGradient id="wayside-lamplight"><stop stopColor="#ae7650"/><stop offset="1" stopColor="#2c1c21"/></radialGradient>
      <radialGradient id="wayside-firelight"><stop stopColor="#ffc178" stopOpacity=".62"/><stop offset="1" stopColor="#d47a45" stopOpacity="0"/></radialGradient></defs>
    <path fill="url(#wayside-lamplight)" d="M0 0h800v420H0Z"/>
    <path fill="#553626" d="m0 304 800-5v121H0Z" />
    <path fill="none" stroke="#372624" strokeWidth="5" d="M20 420l274-118m-98 118 153-118m34 118 9-118m173 118-123-118m303 118L486 302M3 342h797m-800 32h804"/>
    <path fill="none" stroke="#352421" strokeWidth="17" d="M44 0v329M263 0v293M533 0v296M757 0v326M0 41h800M0 289h800M50 31l201 79m293-9 201-69"/>
    <path fill="#39302e" stroke="#523529" strokeWidth="5" d="M323 287V165l27-23h107l27 23v122Z"/>
    <path fill="#473633" stroke="#9e795d" strokeWidth="6" d="M300 292h210v18H300Zm18-23h174v17H318Zm-1-105h173v15H317Z"/>
    <path fill="#261a21" d="M353 268v-57q48-57 100 0v57Z"/>
    <ellipse cx="404" cy="244" rx="171" ry="94" fill="url(#wayside-firelight)"/>
    <path fill="#eb8342" d="M366 259q11-13 17-36 1 14 9 20 4-31 20-53-4 32 17 45 5-12 5-20 19 26 4 44Z"/>
    <path fill="#fccc7a" d="M391 260q5-20 12-31 1 17 10 18l8-12q7 17 3 25Z"/>
    <path fill="#353637" stroke="#593b2b" strokeWidth="9" d="M103 199v-61q31-57 80 0v61Zm510 0v-61q37-57 82 0v61Z"/>
    <path fill="none" stroke="#9e7d51" strokeWidth="3" d="M113 172h60m-30-52v75m481-23h60m-30-51v74"/>
    <path fill="#4c301f" stroke="#2c1c1d" strokeWidth="6" d="M43 327v-19l144-16 111 20v18l-111 20Zm47 10v50m161-47v40m260-64v-19l120-20 145 16v24l-151 18Zm35 11v52m173-54v53"/>
    <path fill="#c2a27b" d="M181 294v-12h12v12Zm440-11v-19h14v18Z"/><path fill="#f4ac62" d="M184 282q-2-9 3-15 5 5 2 15m435-18q-2-11 4-17 6 8 1 17"/>
  </svg>;
}

const rooms = [
  { heading:'Wayside Inn', atmosphere:'A fire still burns behind the empty tables.' },
  { heading:'Blacksmith', atmosphere:'Embers glow in the forge. The hammer has gone quiet.', image:forge },
  { heading:'Village Shrine', atmosphere:'Candles gutter in the silence behind the altar.', image:shrine },
];

export function RoomEncounter({ building, event, card, onChoice, onContinue }: {
  building?: number | undefined; event: RoomEvent & {result?:string}; card?: CardId | undefined; onChoice?: ((take:boolean)=>void) | undefined; onContinue:()=>void;
}) {
  const place = building === undefined ? undefined : rooms[building];
  const hex = event.result === 'Found: Hex Box';
  const art = place ? place.image ? <EncounterImage src={place.image} /> : <InnIllustration />
    : <><EncounterImage src={event.heal ? shrine : event.reward || hex ? crypt : ruins} />
        {(event.reward || hex) && <Glyph name={hex ? 'hexBox' : 'cards'} className="encounter-prop" />}</>;
  return <EncounterScene title={place?.heading ?? event.title} kicker={place ? 'Village stop' : event.secret ? 'Secret encounter' : event.reward ? 'Card cache' : 'Encounter'}
    art={art} description={<><p>{event.detail}</p>{event.vaultKey && <strong className="text-accent">Vault Key acquired</strong>}{place && event.title !== place.heading && <p>{event.title}</p>}</>} result={event.result?.startsWith('Found: ') ? <strong className="encounter-found">FOUND</strong> : event.result}>
    {card && <div className="encounter-reward-card" aria-label="Card found"><CardView cardId={card} size="offer" isPreview /></div>}
    {onChoice ? <div className="encounter-card-actions">
      <EncounterChoice label="Take card" onClick={() => onChoice(true)} />
      <EncounterChoice label="Skip" onClick={() => onChoice(false)} />
    </div> : <EncounterChoice autoFocus label="Continue" onClick={onContinue} />}
  </EncounterScene>;
}
