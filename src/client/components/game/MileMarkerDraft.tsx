// --- MILE MARKER DRAFT ---
import { EVENT_LIBRARY } from '../../../shared/game/eventLibrary';
import { MILE_MARKER_LABEL } from '../../../shared/game/areaMap';
import type { DraftPick } from '../../../shared/game/run';
import roadside from '../../assets/terrain/wayside-road.webp';
import { EncounterImage, EncounterScene } from './EncounterScene';
import { EventTile } from './menu/EventLibrary';
import './mileMarker.css';

// --- COPY ---
const MILE_MARKER_NARRATION = 'Three trails lead away from the old stone. Choose one to follow.';

/** The slot index is the logged pick, so only 0, 1 and 2 are valid. */
const isDraftPick = (index: number): index is DraftPick => index === 0 || index === 1 || index === 2;

/** A Mile Marker shows its drafted events as tiles; tapping one follows that event. */
export function MileMarkerDraft({ options, onPick }: { options: readonly string[]; onPick: (pick: DraftPick) => void }) {
  const events = options.map(id => EVENT_LIBRARY.find(event => event.id === id));
  return <EncounterScene title={MILE_MARKER_LABEL} kicker="" fullBleed plainHeading
    art={<EncounterImage src={roadside}/>}
    description={<p className="story-curio-narration">{MILE_MARKER_NARRATION}</p>}>
    <ul className="mile-marker-options" aria-label="Choose an event">
      {events.map((event, index) => event && isDraftPick(index) && <li key={event.id}>
        <button type="button" aria-label={event.rarity + ' event: ' + event.title} onClick={() => onPick(index)}>
          <EventTile event={event}/>
        </button>
      </li>)}
    </ul>
  </EncounterScene>;
}
